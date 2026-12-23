export interface ProviderSummary {
  id: string;
  name: string;
  category: string;
  modelExamples: string;
  verifiedModelsCount: number;
}

export const SUPPORTED_PROVIDERS: readonly ProviderSummary[] = [
  {
    id: "openai",
    name: "OpenAI",
    category: "Frontier & General Purpose",
    modelExamples: "GPT-6.3 Astra, GPT-6.2 Sol, GPT-6 Luna",
    verifiedModelsCount: 4,
  },
  {
    id: "anthropic",
    name: "Anthropic",
    category: "Agentic & Coding Systems",
    modelExamples: "Claude Fable 5.2, Opus 5.5, Sonnet 5.5, Haiku 5.5",
    verifiedModelsCount: 4,
  },
  {
    id: "google",
    name: "Google Gemini",
    category: "Multimodal & Long-Context",
    modelExamples: "Gemini 4 Carbon, Neon, Hydrogen, 3.8 Flash, Flash-Lite",
    verifiedModelsCount: 5,
  },
  {
    id: "mistral",
    name: "Mistral",
    category: "European & Open-Weight GA",
    modelExamples: "Mistral Large 4, Mistral Small 4, Ministral 3 (3B)",
    verifiedModelsCount: 3,
  },
  {
    id: "deepseek",
    name: "DeepSeek",
    category: "High-Efficiency Reasoning",
    modelExamples: "DeepSeek-V4-Pro, DeepSeek-V4.1-Flash",
    verifiedModelsCount: 2,
  },
  {
    id: "groq",
    name: "Hosted Open-Weight (Groq & Together)",
    category: "Low-Latency & Serverless Open Models",
    modelExamples: "GPT-OSS 120B/20B (Groq); Kimi K3.1 Pro, Muse Glimmer, GLM-5.3 Flash (Together)",
    verifiedModelsCount: 5,
  },
] as const;

export const OPTIMIZATION_MECHANISMS = [
  {
    title: "Model selection",
    description:
      "Identify where frontier models are handling classification, extraction, or routine chat that task-matched mid-tier or budget models handle reliably.",
    detail: "Matched to task-specific quality tiers",
  },
  {
    title: "Prompt caching",
    description:
      "Model savings on repeated system prompts and shared context using each provider's actual cache read/write rates and minimum prefix token floors.",
    detail: "Accounts for 64–4,096 token thresholds",
  },
  {
    title: "Batch processing",
    description:
      "Shift asynchronous jobs—like nightly ticket tagging or report summarization—to 24-hour batch tiers where the provider supports them.",
    detail: "Respects provider non-stacking rules",
  },
  {
    title: "Intelligent routing",
    description:
      "Route straightforward queries to a smaller, low-cost model while preserving your current model for complex or ambiguous requests.",
    detail: "Explicit, transparent traffic split",
  },
  {
    title: "Committed-use capacity",
    description:
      "Layer Meterline's flat 20% committed-capacity discount on top of your already-optimized stack—without double-counting prior savings.",
    detail: "Applied cleanly after structural levers",
  },
] as const;

export const LANDING_FAQ_ITEMS = [
  {
    question: "Is my data stored?",
    answer:
      "No login is required to calculate savings. Manual workload inputs remain in your browser's local storage so drafts survive reloads, and plain-English intake sends only your description to the server extraction endpoint (protected by an atomic $5/day cap). Saving a shareable report URL or requesting an email breakdown stores a PII-stripped report snapshot when backend database storage is configured—never exposing emails, company names, or custom workload titles on public links.",
  },
  {
    question: "How accurate is this?",
    answer:
      "Every price in TokenWise traces directly to published provider rate cards with a recorded verification date, and cost math is strictly deterministic—never guessed by an LLM. That said, real-world bills depend on actual token distributions, cache hit rates, and reasoning-token variance, so treat every figure as a planning estimate rather than a guarantee.",
  },
  {
    question: "Do I need to provide my API keys?",
    answer:
      "Never. TokenWise analyzes your workload from the model names, volumes, and token estimates you provide. You never enter OpenAI, Anthropic, Google, Mistral, DeepSeek, or Groq API keys.",
  },
  {
    question: "Will switching models affect output quality?",
    answer:
      "Potentially, which is why TokenWise pairs every downgrade recommendation with task-specific quality tiers backed by public benchmarks and provider docs. Because benchmarks never capture every edge case in your prompts, you should always run your own evaluation suite on real traffic before switching models in production.",
  },
  {
    question: "Is TokenWise free to use?",
    answer:
      "Yes. TokenWise is completely free to use with no signup required. It is built by Meterline (a fictional committed-capacity and routing platform for this product build) to help teams spot wasted LLM spend—and to offer a conversation only when high-savings teams want help capturing deeper discounts.",
  },
] as const;
