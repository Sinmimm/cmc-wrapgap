// RWA ingest for WrapGap — REQUIRES a keyed API key (GATE 1).
// Resolves rwa_id via /v5/real-world-assets/map every run — never hardcoded.
// Status 2 Des 2026: key not yet available; this module fails loudly without
// CMC_API_KEY. Do NOT call with a fake key or mock data.
//
// WrapGap core (to be wired on Day 3 after GATE 1):
//   1. map -> all rwa_id (0 credit)
//   2. issuers/list + issuers per issuer -> rwa_id with >= 2 underlying
//      tokens (crypto_id) — the "same asset, many wrappers" set
//   3. /v3/cryptocurrency/quotes/latest per crypto_id -> live price per wrapper
//   4. gap = |p1 - p2| / mean(p1, p2) per pair; rank descending
//   5. cache snapshot + timestamp; never present a gap as executable
//      arbitrage (liquidity, fees, redemption differ per wrapper).
const { keyed } = require('./cmc');

async function rwaMap({ limit = 100, start = 1 } = {}) {
  return keyed(`/v5/real-world-assets/map?limit=${limit}&start=${start}`);
}

async function rwaInfo(ids) {
  return keyed(`/v5/real-world-assets/info?id=${ids.join(',')}`);
}

async function rwaIssuersList() {
  return keyed('/v5/real-world-assets/issuers/list');
}

async function rwaIssuer(id) {
  return keyed(`/v5/real-world-assets/issuers?id=${id}`);
}

async function rwaQuotes(ids) {
  return keyed(`/v5/real-world-assets/quotes/latest?id=${ids.join(',')}`);
}

module.exports = { rwaMap, rwaInfo, rwaIssuersList, rwaIssuer, rwaQuotes };
