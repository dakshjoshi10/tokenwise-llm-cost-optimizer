# TokenWise by Meterline — Product Metrics

## North Star Metric

**Weekly Qualified High-Savings Reports Generated (WQSR):** Count of unique optimization reports calculated per week identifying **>$500/month in actionable spend reduction** (or generating a public share URL / lead request).

**Why DAU is the Wrong Metric:** Engineering leads and founders do not audit LLM architecture daily. Once a team sizes models, turns on prompt caching, and routes batch traffic, they may not revisit TokenWise for 3–6 months until launching a new AI feature or hitting a billing milestone. Optimizing for Daily Active Users would encourage noisy dashboards instead of solving the core diagnostic job cleanly. WQSR directly measures genuine value delivery and Meterline pipeline creation.

## Three Input Metrics That Drive the North Star

1. **Intake Completion Rate (`%`):** Share of `/optimizer` visitors who complete at least one valid workload (via manual entry or plain-English AI intake) and trigger calculation. Measures onboarding friction and AI extraction accuracy.
2. **Share & Save Action Rate (`%`):** Share of completed reports that result in either generating a PII-free `/report/[id]` link for team Slack discussion or requesting the emailed breakdown. Measures report credibility and virality.
3. **High-Intent Lead Qualification Rate (`%`):** Share of captured emails coming from workloads exceeding `$1,000/month` in potential savings that request Meterline committed-capacity review. Measures alignment between free utility and Meterline ICP.

## What We Would Instrument First

Lightweight, privacy-preserving server-side event counts (strictly aggregate metrics with zero PII or prompts logged):
- `optimizer_view` -> `intake_mode_selected` (`manual` vs `ai`) -> `ai_parse_success_or_fallback` -> `report_calculated` (bucketed by savings tier: `$0`, `<$50`, `$50–$1k`, `>$1k`) -> `share_link_created` -> `lead_submitted` -> `email_accepted`.

## Exact Pivot Threshold

If after **300 completed non-test reports** across Month 1:
- **Intake Completion Rate < 25%**: Simplify token estimation defaults into plain role presets (`Short/Medium/Long prompt`) instead of raw token boxes.
- **High-Savings (`>$1k`) Report -> Call/Lead Rate < 3%** (or `Share Rate < 5%`): Engineers view the numbers as untrustworthy estimates. We would shift immediately from generic calculator math toward **CSV console usage imports** (OpenAI/Anthropic billing exports) plus live prompt spot-checks so recommendations run against audited historical spend rather than user guesses.
