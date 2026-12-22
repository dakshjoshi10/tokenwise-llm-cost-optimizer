# TokenWise by Meterline — Unit Economics Model

> **Disclosure:** Meterline is a fictional company created for this assessment. All contract sizes, margins, CAC estimates, and conversion rates below are explicit modeling assumptions rather than verified commercial results.

## 1. Customer Lifetime Value (LTV) Assumptions

Meterline sells committed-use LLM API capacity at a **20% flat discount off published provider list rates** while purchasing wholesale / reserved compute capacity and running intelligent routing across tiers.

- **Target Qualified Account Spend:** Average mid-market / Series A–B customer spends **$8,000/month** gross LLM list spend, optimizes down to **$3,500/month** via model right-sizing/caching/routing, and routes **$3,500/month** through Meterline at a **20% customer discount** (`$2,800/mo` billed to customer = **$33,600 ACV**).
- **Gross Margin:** Assuming Meterline blends committed wholesale capacity + small-model routing arbitrage at a **25% gross margin** on billed Meterline revenue:
  - Monthly Gross Profit per Customer = `$2,800 * 0.25 = $700/month` (`$8,400/year`).
- **Expected Retention:** With conservative **3% monthly logo churn** (~33-month average lifetime, capped at **24 months** for finance discipline):
  - **Customer LTV (24-month basis) = `$700 * 24 = $16,800` gross profit per customer.**

## 2. Customer Acquisition Cost (CAC) by GTM Channel

TokenWise relies strictly on organic technical distribution and lightweight serverless tooling:

- **Infrastructure Cost per Report:** Groq `openai/gpt-oss-20b` plain-English intake consumes ~`1,200` total tokens (`~$0.0004/call`, hard-capped at `$5/day`), plus free-tier Vercel/Supabase/Resend hosting (`< $0.05` marginal cost per saved report).
- **Organic Community / `Show HN` Channel:** ~$0 ad spend; accounting for 10 hours/week of engineering content creation (`$100/hr` imputed founder time -> `$4,000/mo` across ~800 visitors / ~10 customers): **Blended Organic CAC ~ `$400`**.
- **Developer Teardown + LinkedIn/X Direct Outreach:** Imputed SDR/founder triage time (~45 min/call, 4 calls per closed deal): **Sales-Assisted CAC ~ `$650`**.
- **Meterline Warm Gateway Audit Channel:** Automated trigger to existing metered prospects (~`$120` CAC).
- **Blended Target CAC:** **~`$450–$650`**, yielding an **LTV:CAC ratio of `25:1+`** and **< 1 month gross-margin payback**.

## 3. Break-Even & Profitability Conversion Funnel

For a Sales-Assisted deal costing **`$650` CAC** to achieve a conservative **3:1 LTV:CAC** (`>= $1,950` LTV):
- Even an account spending only **`$1,000/mo` with Meterline** (`$250/mo` gross profit -> `$6,000` 24-month LTV) stays strongly profitable.
- **Required Funnel Rates (Organic SaaS Lead Gen):**
  - **Calculator Visit -> Completed Report:** `45%`
  - **Completed Report -> Email / Call Lead (filtered to >$1k savings):** `8%` overall (`~25%` among high-spend teams)
  - **Lead -> Discovery Call Booked:** `30%`
  - **Call Booked -> Closed-Won Meterline Customer:** `25%`
  - Net Visit-to-Customer Conversion = `0.45 * 0.08 * 0.30 * 0.25 = 0.27%` (or **~1 customer per 370 calculator visitors**, `~1` per `167` completed reports).

## 4. Path to $1M ARR in 18 Months

- Target: **`$1,000,000` ARR** (`$83,333` MRR) by Month 18.
- At **`$2,800` MRR / `$33,600` ACV** per mid-market customer -> **`30` net active customers** needed by Month 18 (adding ~5–6 accounts accounting for 3% monthly churn = **~40 closed-won deals over 18 months**).
- Reverse funnel math:
  - `40` customers / `0.25` close rate = **`160` qualified sales calls** (~`9` calls/month average, scaling to ~15/month by Month 12).
  - `160` calls / `0.30` lead-to-call rate = **`534` high-intent leads** (~`30` leads/month).
  - `534` leads / `0.08` capture rate = **`6,675` completed reports** (~`370` completed reports/month, or ~12 reports/day) across **`~15,000` targeted engineering visitors** over 18 months.

At just ~825 targeted visitors/month (~28/day), TokenWise's organic engineering funnel comfortably supports a `$1M` ARR trajectory without paid advertising.
