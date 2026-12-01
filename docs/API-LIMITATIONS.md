# Where the CMC API holds us back — notes since Day 1

The hackathon asks for an honest note on what the API enables and where it
limits the build. This file is kept current from Day 1 (2 Dec 2026); every
item below was observed live, not assumed.

## Observed live (2 Dec 2026)

1. **Keyless = shared-IP anonymous pool, 429s in bursts.** The first three
   keyless calls at 04:47 WIB all returned HTTP 429, `error_code 1022`
   ("You've reached the limit for anonymous access"). After a ~90s wait, calls
   succeeded — then 429 again after ~2 calls. The pool is shared with every
   other anonymous caller on this egress IP, so a keyless-only demo is
   **unreliable at demo time** unless the fetch is cached (we cache snapshots
   with a timestamp) or a key is used. Mitigation in code: `src/cmc.js`
   retries 429 with exponential backoff (60s → 120s → 240s, max 3 retries).
   A keyed call never hit this pool.
2. **Keyless `quote` shape differs from the docs.** `/v3/cryptocurrency/
   listings/latest` (keyless) returns `quote` as a **list** of quote objects
   (`[{symbol: "USD", price, ...}]`), while the keyed reference documents a
   dict (`{USD: {...}}`). `/v1/global-metrics/quotes/latest` (keyless) DOES
   return a dict. The client (`quoteUSD()` in `src/cmc.js`) normalizes both
   shapes; a parser written from the docs alone would crash on keyless data.
3. **Freshness observed, not assumed.** `listings/latest` item `last_updated`
   was 2026-12-01T21:55:03Z on a fetch at 21:55:17Z — ~14s lag, consistent
   with the changelog claim of 15s updates for listings/quotes. Fear & Greed
   `update_time` was 21:38:10Z on a 21:51:33Z fetch (~13 min old) — that
   index updates far less often; the UI shows its own timestamp.
4. **RWA endpoints are keyed-only.** No RWA endpoint exists on the keyless
   surface, so the core of WrapGap cannot even be probed until GATE 1 (the
   builder's key) lands. This is the single biggest schedule risk: Day 1–2
   can only build the keyless shell.

## Known from the docs (to verify live once the key lands)

5. **`/v5/real-world-assets/market-pairs/list` is Growth+ only** — not in the
   Startup event tier. WrapGap is designed to avoid it entirely: wrappers are
   priced via `/v3/cryptocurrency/quotes/latest` per underlying `crypto_id`,
   not via market pairs.
6. **Issuer endpoints carry identity + roster only** — name, website, logo,
   token list. No custody, audit, redemption terms, jurisdiction, or
   counterparty risk fields. Any "trust score" built from these fields alone
   would be invented; WrapGap will not claim one.
7. **CMC AI endpoints (generative answers + sources) are Enterprise only** —
   not available on the Startup event tier; not part of this build.
8. **Credit unit:** 1 credit per 250 results on most current market-data
   endpoints; 1 per 100 data points on historical endpoints. A full RWA
   snapshot (~7,937 assets ÷ 250) costs ~32 credits — cheap against the
   450,000/month Startup quota, so credit is not a constraint for this build.
