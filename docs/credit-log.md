# Credit log — WrapGap (CMC API)

Keyless calls have no billed account; `credit_count` is what the API reports
per call (informational). Keyed calls will be billed against the Startup
event quota (450,000/month) once the key lands — tracked here per run.

## 2 Dec 2026 — Day 1 (keyless verification, all times WIB)

| # | Time | Endpoint | Base | Result | credit_count |
|---|---|---|---|---|---|
| 1 | 04:47 | /v3/cryptocurrency/listings/latest?limit=5 | public-api | 429, error 1022 (shared-IP pool exhausted) | 0 |
| 2 | 04:47 | /v3/fear-and-greed/latest | public-api | 429, error 1022 | 0 |
| 3 | 04:47 | /v1/global-metrics/quotes/latest | public-api | 429, error 1022 | 0 |
| 4 | ~04:49 | /v3/cryptocurrency/listings/latest?limit=5 | public-api | 200 (after ~90s backoff) | 1 |
| 5 | ~04:49 | /v3/cryptocurrency/listings/latest?limit=5 | trial-pro-api | 200 | 1 |
| 6–8 | ~04:50 | /v3/cryptocurrency/listings/latest?limit=5 (×3) | public-api | 429 ×3, error 1022 | 0 |
| 9 | ~04:51 | /v3/fear-and-greed/latest | public-api | 200 — value 11, "Extreme fear", update_time 2026-12-01T21:38:10Z | 1 |
| 10 | ~04:53 | /v1/global-metrics/quotes/latest | public-api | 200 — total mcap $2,071,042,607,856; vol24h $73,273,569,834 | 1 |
| 11 | ~04:55 | /v3/cryptocurrency/listings/latest?limit=3 | public-api | 200 — BTC $60,286.56, ETH $1,676.55, USDT $1.00 | 1 |

**Day-1 totals (verification):** 11 keyless calls, 5 successful, 6 × 429 (all recovered by
waiting, none by changing code). Successful credit_count sum: **5**
(1 per call). No keyed calls yet — key not available (GATE 1 pending).

## 2 Dec 2026 — Day 1 (fetch runs via `npm run fetch`, times UTC)

| Run | Time (UTC) | Endpoint | Result | credit_count |
|---|---|---|---|---|
| fetch-1 | 21:56–22:04 | listings/latest?limit=10 | 200 after 1× 60s backoff | 1 |
| fetch-1 | 21:56–22:04 | fear-and-greed/latest | **FAILED — 429 through all 4 attempts (60s+120s+240s, ~7 min)**; script exited 1, no snapshot written | 0 |
| fetch-1 | 21:56–22:04 | global-metrics/quotes/latest | never attempted (script exited) | 0 |
| fetch-2 | 22:05 | listings/latest?limit=10 | 200, no retry needed | 1 |
| fetch-2 | 22:05 | fear-and-greed/latest | 200 — value 11, "Extreme fear" | 1 |
| fetch-2 | 22:05 | global-metrics/quotes/latest | 200 — mcap $2,069,956,040,639 | 1 |

Fetch-1's hard failure led to a Day-1 fix: `fetch-keyless.js` now attempts
each endpoint independently, records failures in `latest.json.errors`, and still
writes the snapshot if ≥ 1 endpoint succeeded (UI shows which sections are
missing instead of showing stale numbers). Fetch-2 proved it: 3/3 ok,
snapshot `fetched_at 2026-12-01T22:05:02Z`, credit total 3.

**Pattern observed:** the anonymous pool allows ~2 calls, then 429s for
~90–120s. `src/cmc.js` implements backoff 60s → 120s → 240s accordingly.

## Budget (plan)

- Keyless Day-1 snapshot (`npm run fetch`): 3 calls/run, 1 credit each.
- Full RWA snapshot once keyed: map 0 + issuers/list 1 + issuers ~N + quotes
  ~32 → budgeted < 100 credits/run; 10 runs/day ≈ 1,000/day vs 450,000/month.
