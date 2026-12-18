# Customer Discovery Interview Guide — TokenWise

**Purpose:** Conduct **3 real 10–15 minute interviews** with people who pay for LLM APIs (developers, startup founders, or engineering leads) as required for `CUSTOMER_CONVERSATIONS.md`.  
**Rules:**
- Every interviewee, quote, and spend band in `CUSTOMER_CONVERSATIONS.md` must come from a real conversation.
- Do not lead the witness or pitch Meterline/TokenWise before understanding their current workflow.
- Target output per interview for `CUSTOMER_CONVERSATIONS.md`: **150–300 words**, including name or initials, role, company stage, approximate monthly LLM spend, **3+ direct verbatim quotes**, the most surprising thing they said, and what it changed in the product.

---

## 1. Pre-Interview Setup (1 minute)

- Confirm permission to take notes and use anonymized initials/role/stage + direct quotes in a product build write-up.
- Clarify that this is a 10–15 minute discovery chat about how teams manage LLM API costs—no sales pitch.

---

## 2. Neutral Interview Script (10–15 minutes)

### A. Context & Spend Baseline (2–3 minutes)
1. What is your role, and what stage is your company or product at right now?
2. Which LLM providers and specific models are you currently running in production?
3. Roughly how much are you spending per month on LLM APIs today?

### B. Workload Characteristics & Visibility (3–4 minutes)
4. Walk me through your main LLM workloads (e.g., user-facing chat, classification/extraction, summarization, coding, RAG, agents). Which one drives the biggest share of your bill?
5. How do you currently monitor or forecast that spend? What happens when a bill surprises you?

### C. Cost-Reduction Attempts & Model Switching Friction (3–4 minutes)
6. Have you tried reducing your LLM bill before? What did you try, and what happened?
7. What makes you hesitate to downgrade a workload from a flagship model to a smaller or cheaper model?
8. Are you currently using prompt caching or batch processing? If not, what stopped you (latency, engineering time, unclear savings)?

### D. Trust & Committed-Use Capacity (3 minutes)
9. If a free tool analyzed your workload and suggested cheaper models or caching/batch changes, what evidence would you need to actually trust the recommendation enough to test it?
10. Suppose you could get roughly 20% off list API pricing in exchange for committed usage or routing through a gateway—would you consider that, or what would hold you back?

---

## 3. Note-Taking Template (Copy once per interviewee)

```markdown
### Conversation N — [Name or Initials]
- **Date:** YYYY-MM-DD
- **Duration:** XX minutes
- **Role:** [e.g., CTO / Senior Backend Engineer]
- **Company Stage:** [e.g., Seed-stage B2B SaaS, ~12 employees]
- **Approximate Monthly LLM Spend:** $[X]/month (or band)
- **Current Providers & Models:** [e.g., OpenAI gpt-6.2-sol, Anthropic claude-sonnet-5-5]
- **Primary Workloads:** [e.g., support triage + document extraction]

**Raw Notes:**
- How they monitor spend:
- Previous optimization attempts:
- Switching concerns:
- Caching / batch status:
- What builds trust in a report:
- Reaction to committed-use capacity:

**3+ Direct Quotes (verbatim):**
1. "..."
2. "..."
3. "..."

**Most Surprising Thing They Said:**
- ...

**What This Changed in TokenWise:**
- ...
```
