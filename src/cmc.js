// CMC API client — keyless (public-api) + keyed (pro-api).
// Key NEVER hardcoded: read from process.env.CMC_API_KEY only.
const KEYLESS_BASE = 'https://pro-api.coinmarketcap.com/public-api';
const KEYED_BASE = 'https://pro-api.coinmarketcap.com';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// GET with exponential backoff on 429.
// Keyless pool is SHARED by IP: expect 429 bursts ("error_code 1022,
// limit for anonymous access"). Observed 2 Des 2026: ~2 calls succeed,
// then 429 for ~90-120s. Backoff 60s -> 120s -> 240s.
async function getJson(url, { headers = {}, retries = 3 } = {}) {
  let delay = 60_000;
  for (let attempt = 0; attempt <= retries; attempt++) {
    const res = await fetch(url, { headers });
    const body = await res.json().catch(() => null);
    // error_code is '0' (string) on some endpoints and 0 (number) on others
    // (global-metrics returns numeric 0) — accept both.
    if (res.ok && body && body.status && String(body.status.error_code) === '0') return body;
    if (res.status === 429 && attempt < retries) {
      console.error(`429 on ${url} — backoff ${delay / 1000}s (attempt ${attempt + 1}/${retries})`);
      await sleep(delay);
      delay *= 2;
      continue;
    }
    throw new Error(`CMC ${res.status} ${url}: ${JSON.stringify(body?.status ?? body)}`);
  }
}

// QUIRK (verified live 2 Des 2026): keyless listings/quotes return `quote` as a
// LIST of quote objects [{symbol:'USD', price, ...}], NOT the dict {USD: {...}}
// documented for the keyed API. global-metrics/quotes/latest DOES return a
// dict. Normalize both shapes here so callers never assume one.
function quoteUSD(entry) {
  const q = entry.quote;
  if (Array.isArray(q)) return q.find((x) => x.symbol === 'USD') ?? q[0];
  return q.USD;
}

async function keyless(path) {
  return getJson(`${KEYLESS_BASE}${path}`);
}

function keyedHeaders() {
  const key = process.env.CMC_API_KEY;
  if (!key) throw new Error('CMC_API_KEY not set — RWA endpoints need a key (GATE 1 pending).');
  return { 'X-CMC_PRO_API_KEY': key };
}

async function keyed(path) {
  return getJson(`${KEYED_BASE}${path}`, { headers: keyedHeaders() });
}

module.exports = { keyless, keyed, quoteUSD, KEYLESS_BASE, KEYED_BASE };
