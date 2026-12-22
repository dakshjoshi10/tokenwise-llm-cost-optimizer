# TokenWise by Meterline — Demo Video Script

> **Status:** `[NOT YET RECORDED]` — Record this 2–3 minute walkthrough once live Vercel deployment, Supabase persistence, and Resend credentials are active, then add the video link to `README.md`.

---

## Target Duration: 2 minutes 30 seconds

### 1. Hook & Problem (0:00 – 0:25)
- **Screen:** Landing page hero (`Smarter models. Lower costs.`).
- **Voiceover:** "Most engineering teams pick a flagship model at launch and send every request—even simple ticket tagging—there forever. TokenWise is a free, zero-login LLM cost optimizer for Meterline that answers where your API bill actually goes and what you can safely cut without breaking quality."

### 2. Plain-English AI Intake + Human Review (0:25 – 1:05)
- **Screen:** Navigate to `/optimizer` -> switch to **Describe with AI** -> paste plain-English workload -> click **Extract structured fields**.
- **Voiceover:** "Estimating token counts manually is painful, so visitors can describe their stack in plain English. Under the hood, Groq extracts structured JSON—bounded by an atomic `$5/day` Upstash Redis Lua spend cap—while keeping all dollar calculations out of the LLM. Notice TokenWise surfaces `Explicit`, `Inferred`, and `Missing` provenance badges so engineers verify assumptions before running the math."

### 3. Deterministic Results & Non-Double-Counting (1:05 – 1:50)
- **Screen:** Click **Confirm & load into calculator** -> **Calculate my savings** -> show 5 KPI cards, Recharts lever breakdown, top-3 alternatives table, and toggle **+ Assumed 20% Meterline**.
- **Voiceover:** "The deterministic TypeScript engine applies levers sequentially—model downgrade first, then provider-specific prompt caching, then 24-hour batch discounts without double-counting non-stacking providers like Groq, and finally intelligent routing. Every placement traces to verified provider pricing docs and task quality tiers. Above $1,000/month in savings, TokenWise surfaces Meterline's optional 20% committed-capacity scenario separately from baseline levers."

### 4. Growth Loop: Shareable Public Report & Lead Capture (1:50 – 2:30)
- **Screen:** Click **Generate shareable link** -> open `/report/[id]` in clean tab -> mention dynamic `1200x630` Open Graph image & threshold lead email capture.
- **Voiceover:** "Finally, engineers can generate a sanitized public report link stripped of emails, company names, and custom prompt labels—complete with a dynamic 1200×630 Open Graph preview card for Slack or X—and optionally email the report via Resend protected by multi-tier Upstash rate limits. Thanks for watching."
