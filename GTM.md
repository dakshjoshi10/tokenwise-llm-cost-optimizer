# TokenWise by Meterline — Go-To-Market Plan

> **Note:** Meterline is a fictional company created for this assessment. All channel budgets and week-1 targets below represent an actionable launch plan rather than historical performance.

## Target User

**Primary Persona:** Staff Software Engineer, Head of AI Platform, or VP of Engineering at a **Series A–B B2B SaaS company** (20–120 employees, $2M–$15M ARR) running **2 to 6 customer-facing or background LLM workflows** in production. They manage an API bill between $1,500 and $25,000/month across OpenAI or Anthropic and own cloud infrastructure margin targets.

## The Trigger Moment

They rarely look for optimization tools during initial prototyping. The search starts immediately after a **finance review, margin alert, or post-launch traffic spike** when monthly LLM spend jumps by $3,000+ overnight—typically caused by sending simple classification or summarization requests to a frontier chat model without prompt caching or async batching. They search queries like *"reduce OpenAI API cost without quality loss"*, *"Anthropic vs Gemini prompt caching cost comparison"*, or *"how much does LLM batch processing save"*.

## Where They Spend Time Online

- **Technical Communities:** Hacker News (`Show HN` infra tools), **Latent Space** Discord, **MLOps Community** Slack (`#llms-in-production`), and `r/LocalLLaMA`.
- **Newsletters & Feeds:** *TLDR AI*, *Ben's Bites*, *Import AI*, and engineering cost-postmortem threads on X (followers of Simon Willison, Swyx, and Hamel Husain).

## Getting the First 100 Users in 30 Days ($0 Paid Budget)

1. **Days 1–7 (`Show HN` + Transparent Teardown Post):** Publish a benchmark-backed engineering breakdown showing exact math for a 2-workload support & tagging stack (without double-counting caching and batching), linking directly to the zero-signup calculator. Target: **40 users**.
2. **Days 8–18 (Interactive Public Report Seeding):** Publish 4 anonymized `/report/[id]` examples across common stacks (RAG support bot, nightly extraction, SQL code assistant, multi-step triage) in Latent Space, MLOps Community Slack, and LinkedIn/X replies to engineers complaining about OpenAI/Anthropic bills. Target: **35 users**.
3. **Days 19–30 (Direct Founder/Eng-Lead Audits & Developer Tool Directories):** Submit TokenWise to developer directories (Product Hunt, There's An AI For That, GitHub awesome-llm-ops lists) and offer free architecture sanity checks via plain-English paste. Target: **25 users**.

## Distribution Channel Unique to Meterline

**Meterline Gateway Shadow Audits:** Unlike standalone calculators, Meterline operates an API routing gateway. Meterline can passively flag existing single-provider pass-through accounts with repetitive prefixes or low-complexity classifications, automatically emailing account owners a pre-filled TokenWise snapshot showing how much they would save by enabling routing plus committed capacity.

## What Good Week-1 Numbers Look Like

- **120+ unique calculator sessions** with **>= 45% completion** from input to full optimization dashboard.
- **20+ generated public share links** (`/report/[id]`) as teams paste findings into engineering Slack channels.
- **8–12 captured leads** (`>= 2` with estimated monthly savings above `$1,000/mo` requesting Meterline committed-capacity follow-up).
