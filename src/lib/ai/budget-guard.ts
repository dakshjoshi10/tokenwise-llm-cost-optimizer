import { createHash } from "node:crypto";
import { getModelById } from "@/lib/pricing/catalog";
import { DEFAULT_GROQ_INTAKE_MODEL } from "@/lib/ai/prompts";

export const HARD_DAILY_SPEND_CAP_USD = 5.0 as const;
export const DEFAULT_IP_RPM_LIMIT = 6 as const;
export const DEFAULT_MAX_CONCURRENT_REQUESTS = 5 as const;
export const MAX_COMPLETION_TOKENS = 1_500 as const;
export const MAX_ESTIMATED_PROMPT_TOKENS = 4_000 as const;
export const BUDGET_KEY_TTL_SECONDS = 26 * 60 * 60; // 26h preserves audit trail across UTC midnight

export interface BudgetReservationResult {
  allowed: boolean;
  currentMicrodollars: number;
  capMicrodollars: number;
  reservedMicrodollars: number;
  budgetKey: string;
}

export interface RateLimitResult {
  allowed: boolean;
  count: number;
  limit: number;
  retryAfterSeconds: number;
}

export interface ConcurrencyLeaseResult {
  acquired: boolean;
  current: number;
}

export interface AtomicRedisStore {
  reserveBudget(params: {
    key: string;
    reserveMicrodollars: number;
    capMicrodollars: number;
    ttlSeconds: number;
  }): Promise<{ allowed: boolean; currentMicrodollars: number }>;

  reconcileBudget(params: {
    key: string;
    reservedMicrodollars: number;
    actualMicrodollars: number;
  }): Promise<number>;

  checkRateLimit(params: {
    key: string;
    limit: number;
    windowSeconds: number;
  }): Promise<{ allowed: boolean; count: number }>;

  acquireConcurrency(params: {
    key: string;
    maxConcurrent: number;
    ttlSeconds: number;
  }): Promise<{ acquired: boolean; current: number }>;

  releaseConcurrency(params: { key: string }): Promise<void>;
}

const RESERVE_BUDGET_LUA = `
local current = tonumber(redis.call('GET', KEYS[1]) or '0')
local reserve = tonumber(ARGV[1])
local cap = tonumber(ARGV[2])
local ttl = tonumber(ARGV[3])
if current + reserve > cap then
  return {0, current}
end
local updated = redis.call('INCRBY', KEYS[1], reserve)
redis.call('EXPIRE', KEYS[1], ttl, 'NX')
return {1, updated}
`;

const RECONCILE_BUDGET_LUA = `
local current = tonumber(redis.call('GET', KEYS[1]) or '0')
local reserved = tonumber(ARGV[1])
local actual = tonumber(ARGV[2])
local refund = reserved - actual
if refund <= 0 then
  return current
end
if refund > current then
  refund = current
end
return redis.call('DECRBY', KEYS[1], refund)
`;

const RATE_LIMIT_LUA = `
local count = redis.call('INCR', KEYS[1])
local ttl = tonumber(ARGV[1])
if count == 1 then
  redis.call('EXPIRE', KEYS[1], ttl)
end
return count
`;

const ACQUIRE_CONCURRENCY_LUA = `
local current = tonumber(redis.call('GET', KEYS[1]) or '0')
local maxConcurrent = tonumber(ARGV[1])
local ttl = tonumber(ARGV[2])
if current >= maxConcurrent then
  return {0, current}
end
local updated = redis.call('INCR', KEYS[1])
redis.call('EXPIRE', KEYS[1], ttl)
return {1, updated}
`;

const RELEASE_CONCURRENCY_LUA = `
local current = tonumber(redis.call('GET', KEYS[1]) or '0')
if current <= 1 then
  redis.call('DEL', KEYS[1])
  return 0
end
return redis.call('DECR', KEYS[1])
`;

async function evalUpstashLua<T>(
  restUrl: string,
  restToken: string,
  script: string,
  keys: string[],
  args: (string | number)[],
): Promise<T> {
  const endpoint = `${restUrl.replace(/\/$/, "")}`;
  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${restToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify([
      "EVAL",
      script,
      keys.length,
      ...keys,
      ...args.map(String),
    ]),
    signal: AbortSignal.timeout(3_000),
  });

  if (!response.ok) {
    throw new Error(`Upstash Redis returned HTTP ${response.status}`);
  }

  const payload = (await response.json()) as { result?: T; error?: string };
  if (payload.error) {
    throw new Error(`Upstash Redis error: ${payload.error}`);
  }
  return payload.result as T;
}

export function createUpstashRedisStore(
  restUrl: string,
  restToken: string,
): AtomicRedisStore {
  return {
    async reserveBudget({ key, reserveMicrodollars, capMicrodollars, ttlSeconds }) {
      const res = await evalUpstashLua<[number, number]>(
        restUrl,
        restToken,
        RESERVE_BUDGET_LUA,
        [key],
        [reserveMicrodollars, capMicrodollars, ttlSeconds],
      );
      return {
        allowed: Number(res[0]) === 1,
        currentMicrodollars: Number(res[1]),
      };
    },

    async reconcileBudget({ key, reservedMicrodollars, actualMicrodollars }) {
      const res = await evalUpstashLua<number>(
        restUrl,
        restToken,
        RECONCILE_BUDGET_LUA,
        [key],
        [reservedMicrodollars, actualMicrodollars],
      );
      return Number(res);
    },

    async checkRateLimit({ key, limit, windowSeconds }) {
      const count = Number(
        await evalUpstashLua<number>(
          restUrl,
          restToken,
          RATE_LIMIT_LUA,
          [key],
          [windowSeconds],
        ),
      );
      return { allowed: count <= limit, count };
    },

    async acquireConcurrency({ key, maxConcurrent, ttlSeconds }) {
      const res = await evalUpstashLua<[number, number]>(
        restUrl,
        restToken,
        ACQUIRE_CONCURRENCY_LUA,
        [key],
        [maxConcurrent, ttlSeconds],
      );
      return {
        acquired: Number(res[0]) === 1,
        current: Number(res[1]),
      };
    },

    async releaseConcurrency({ key }) {
      await evalUpstashLua<number>(
        restUrl,
        restToken,
        RELEASE_CONCURRENCY_LUA,
        [key],
        [],
      );
    },
  };
}

/**
 * In-memory atomic test double simulating Redis single-threaded Lua execution.
 * Used exclusively in automated tests to verify concurrent race prevention.
 */
export function createInMemoryTestRedisStore(): AtomicRedisStore {
  const numbers = new Map<string, number>();

  return {
    async reserveBudget({ key, reserveMicrodollars, capMicrodollars }) {
      const current = numbers.get(key) ?? 0;
      if (current + reserveMicrodollars > capMicrodollars) {
        return { allowed: false, currentMicrodollars: current };
      }
      const updated = current + reserveMicrodollars;
      numbers.set(key, updated);
      return { allowed: true, currentMicrodollars: updated };
    },

    async reconcileBudget({ key, reservedMicrodollars, actualMicrodollars }) {
      const current = numbers.get(key) ?? 0;
      const refund = Math.min(
        current,
        Math.max(0, reservedMicrodollars - actualMicrodollars),
      );
      const updated = current - refund;
      numbers.set(key, updated);
      return updated;
    },

    async checkRateLimit({ key, limit }) {
      const updated = (numbers.get(key) ?? 0) + 1;
      numbers.set(key, updated);
      return { allowed: updated <= limit, count: updated };
    },

    async acquireConcurrency({ key, maxConcurrent }) {
      const current = numbers.get(key) ?? 0;
      if (current >= maxConcurrent) {
        return { acquired: false, current };
      }
      const updated = current + 1;
      numbers.set(key, updated);
      return { acquired: true, current: updated };
    },

    async releaseConcurrency({ key }) {
      const current = numbers.get(key) ?? 0;
      numbers.set(key, Math.max(0, current - 1));
    },
  };
}

export function getUtcDateKey(now: Date = new Date()): string {
  return now.toISOString().slice(0, 10);
}

export function buildDailyBudgetKey(now: Date = new Date()): string {
  return `tokenwise:llm:budget:${getUtcDateKey(now)}`;
}

export function resolveDailyCapMicrodollars(envCapRaw?: string): number {
  const parsed = envCapRaw ? Number(envCapRaw) : HARD_DAILY_SPEND_CAP_USD;
  const boundedUsd =
    Number.isFinite(parsed) && parsed > 0
      ? Math.min(HARD_DAILY_SPEND_CAP_USD, parsed)
      : HARD_DAILY_SPEND_CAP_USD;
  return Math.round(boundedUsd * 1_000_000);
}

export function estimateConservativeReservationMicrodollars(
  modelId: string = DEFAULT_GROQ_INTAKE_MODEL,
): number {
  const model = getModelById(modelId);
  if (
    model &&
    model.pricingPer1M.inputUsd !== null &&
    model.pricingPer1M.outputUsd !== null
  ) {
    // 1 token at $1/1M = 1 microdollar -> exact microdollar ceiling with 25% safety buffer
    const rawMicrodollars =
      MAX_ESTIMATED_PROMPT_TOKENS * model.pricingPer1M.inputUsd +
      MAX_COMPLETION_TOKENS * model.pricingPer1M.outputUsd;
    return Math.ceil(rawMicrodollars * 1.25);
  }
  // Fallback conservative ceiling ($0.02/request) if an unlisted env override model is supplied
  return 20_000;
}

export function computeActualMicrodollars(
  modelId: string,
  promptTokens: number,
  completionTokens: number,
): number | null {
  if (
    !Number.isFinite(promptTokens) ||
    !Number.isFinite(completionTokens) ||
    promptTokens < 0 ||
    completionTokens < 0
  ) {
    return null;
  }
  const model = getModelById(modelId);
  if (
    !model ||
    model.pricingPer1M.inputUsd === null ||
    model.pricingPer1M.outputUsd === null
  ) {
    return null;
  }
  return Math.ceil(
    promptTokens * model.pricingPer1M.inputUsd +
      completionTokens * model.pricingPer1M.outputUsd,
  );
}

export function hashClientIp(ip: string): string {
  return createHash("sha256").update(ip).digest("hex").slice(0, 16);
}
