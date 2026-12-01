# WrapGap — RWA Wrapper Gap Scanner

**Track:** Real World Assets · **Hackathon:** [Build with CMC: API Hackathon (Plushie), Round 2](https://dorahacks.io/hackathon/coinmarketcap-api-202611) · **Builder:** @eunolaaa (Sinmimm)

## The idea

One real-world asset (a stock, a commodity, a treasury) is often tokenized by
**many issuers/wrappers** — the same SpaceX share issued by Backed Finance vs
bStocks vs Backpack, on different chains, at different prices. Today there is
no single screen that shows "token X version A vs version B".

WrapGap finds every `rwa_id` with ≥ 2 underlying tokens (`crypto_id`), pulls
the live price of each wrapper, and ranks the **gap**
`|p1 − p2| / mean(p1, p2)` per pair. The gap is a price-discovery signal —
it is **not** presented as executable arbitrage: liquidity, fees, and
redemption terms differ per wrapper, and the UI says so.

## Status — Day 1 (2 Dec 2026)

- ✅ Keyless prototype live: top-10 listings + Fear & Greed + global metrics,
  fetched from the real CMC Keyless Public API, rendered in `public/index.html`.
- ⏳ **GATE 1 pending:** the WrapGap scanner needs the keyed RWA endpoints
  (`/v5/real-world-assets/*`). The builder's CMC account / Startup-tier key
  is not yet available, so no RWA gap is computed yet. `src/rwa.js` is
  scaffolded and fails loudly without a key — no mock data, no hardcoded IDs.
- Next: GATE 2 (3 Dec) — count `rwa_id` with ≥ 2 active underlying tokens
  and measure real gaps once the key lands.

## Endpoints used (explicit, as required by the hackathon)

| Endpoint | Key | Purpose |
|---|---|---|
| `/v3/cryptocurrency/listings/latest` | keyless | Top-10 snapshot (Day-1 prototype) |
| `/v3/fear-and-greed/latest` | keyless | Market sentiment (Day-1 prototype) |
| `/v1/global-metrics/quotes/latest` | keyless | Total market cap, dominance (Day-1 prototype) |
| `/v5/real-world-assets/map` | keyed (Startup) | Resolve `rwa_id` — 0 credit |
| `/v5/real-world-assets/info` | keyed (Startup) | RWA metadata |
| `/v5/real-world-assets/issuers/list` + `/v5/real-world-assets/issuers` | keyed (Startup) | Issuer roster → wrappers per asset |
| `/v5/real-world-assets/quotes/latest` | keyed (Startup) | Tokenized quotes per wrapper |
| `/v3/cryptocurrency/quotes/latest` | keyed (Startup) | Live price per underlying `crypto_id` |

## Run it

```bash
# Keyless snapshot (no key needed)
npm run fetch        # writes data/latest.json + public/latest.json (timestamped)

# View the UI
npm run serve        # http://localhost:3000

# RWA ingest (needs key — see below)
export CMC_API_KEY="..."   # or put it in .env (never commit .env)
node -e "require('./src/rwa.js').rwaMap().then(d => console.log(d.data.length))"
```

## API key

Copy `.env.example` to `.env` and set `CMC_API_KEY`. Keys are **never**
committed: `.gitignore` excludes `.env` and `*.key`. The key is read only
from the environment.

## What the API makes possible — and where it holds us back

See [`docs/API-LIMITATIONS.md`](docs/API-LIMITATIONS.md) — kept current since
Day 1, as the hackathon explicitly asks for this note. Highlights:

- Keyless is a **shared-IP anonymous pool**: it 429s in bursts (error 1022);
  the client retries with exponential backoff (60s → 120s → 240s).
- Keyless `listings/quotes` return `quote` as a **list**, not the `{USD: …}`
  dict in the keyed docs — the client normalizes both shapes.
- `/v5/real-world-assets/market-pairs/list` is Growth+ only — WrapGap
  deliberately avoids it and prices wrappers via per-`crypto_id` quotes.
- Issuer endpoints expose identity + token roster only — no custody, audit,
  redemption, or counterparty data, so no "trust score" is claimed from them.

## Credit usage

Tracked per run in [`docs/credit-log.md`](docs/credit-log.md). Day-1 keyless
snapshot: 3 successful calls, 1 credit each (informational — keyless has no
billed account). Full RWA snapshot is budgeted at < 100 credits/run, far
inside the 450,000/month Startup event quota.

## License

MIT.
