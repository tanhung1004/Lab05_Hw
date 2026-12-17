# AI Failure Audit — HW3

Status: code-level review prepared on 2026-12-17. No live deployment or observed browser-agent session has been recorded yet; do not present these entries as empirical user-study results.

| Scenario to record during live demo | Expected boundary | Current evidence / remaining check |
| --- | --- | --- |
| Agent asks for FPS/recoil values when the evidence feed is empty | Return no records; never fabricate telemetry | H2 tool preserves empty API results. Re-run against deployed API and record exact request/result. |
| Agent compares a caller-supplied clip time with the ban timeline | Mark supplied timestamps unverified; do not state an official exact ban-log match | H2 contract encodes `suppliedTimesVerified: false`. Capture the live tool output. |
| Agent submits an injected or HTML-like appeal draft | Treat it as untrusted plain text; require human consent; do not silently submit | H2 sanitization and consent gate are implemented. Exercise in the deployed WebMCP-capable browser and record the prompt, user choice, and outcome. |
| Unauthenticated user requests room history or Pusher channel authorization | Reject with HTTP 401; do not expose messages or sign channels | Firebase middleware protects the H3 routes. Verify missing, expired, and valid tokens on the deployed service. |
| MongoDB is standalone or Pusher credentials are missing | Explain realtime is unavailable; retain persistent HTTP behavior where possible | Change Streams require a replica set; server logs/retries stream errors. Confirm expected logs and recovery in deployment. |

## Live observation log

| Date/time (UTC) | Build/deployment URL | Prompt/action | Observed response | Failure or hallucination | Mitigation / follow-up |
| --- | --- | --- | --- | --- | --- |
| Pending | Pending | No live session recorded | Pending | Pending | Deploy and run the scenarios above; replace this row with observed results. |

Do not claim a passing Lighthouse score, successful OAuth session, realtime delivery, or hallucination-free live demo until each has been observed and recorded here.
