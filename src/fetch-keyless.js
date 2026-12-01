// Fetch keyless snapshot: top-10 listings + fear & greed + global metrics.
// Writes data/latest.json (gitignored raw) AND public/latest.json (committed,
// timestamped demo snapshot). Live data only — no mock, no fallback numbers.
// RESILIENCE: the keyless pool is shared-IP and 429s for long stretches
// (observed 2 Des 2026: fear-and-greed 429 through 4 attempts over ~7 min).
// Each endpoint is attempted independently; failures are recorded in
// out.errors and the snapshot is still written if >= 1 endpoint succeeded.
// Exit 0 iff >= 1 endpoint succeeded, else 1.
const fs = require('fs');
const path = require('path');
const { keyless, quoteUSD } = require('./cmc');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function main() {
  const out = {
    fetched_at: new Date().toISOString(),
    source: 'CoinMarketCap Keyless Public API (https://pro-api.coinmarketcap.com/public-api)',
    endpoints: {},
    errors: {},
    credit_count_total: 0,
  };
  let ok = 0;

  try {
    const listings = await keyless('/v3/cryptocurrency/listings/latest?limit=10');
    out.credit_count_total += listings.status.credit_count;
    out.endpoints['/v3/cryptocurrency/listings/latest'] = listings.status;
    out.top10 = listings.data.map((c) => {
      const q = quoteUSD(c);
      return {
        id: c.id,
        name: c.name,
        symbol: c.symbol,
        cmc_rank: c.cmc_rank,
        price_usd: q.price,
        market_cap_usd: q.market_cap,
        volume_24h_usd: q.volume_24h,
        percent_change_24h: q.percent_change_24h,
        last_updated: c.last_updated,
      };
    });
    ok++;
    console.log('listings ok:', out.top10.length, 'assets, credit', listings.status.credit_count);
  } catch (e) {
    out.errors['/v3/cryptocurrency/listings/latest'] = e.message;
    console.error('listings FAILED:', e.message);
  }

  await sleep(5000);
  try {
    const fg = await keyless('/v3/fear-and-greed/latest');
    out.credit_count_total += fg.status.credit_count;
    out.endpoints['/v3/fear-and-greed/latest'] = fg.status;
    out.fear_greed = fg.data;
    ok++;
    console.log('fear-greed ok:', JSON.stringify(fg.data));
  } catch (e) {
    out.errors['/v3/fear-and-greed/latest'] = e.message;
    console.error('fear-greed FAILED:', e.message);
  }

  await sleep(5000);
  try {
    const gm = await keyless('/v1/global-metrics/quotes/latest');
    out.credit_count_total += gm.status.credit_count;
    out.endpoints['/v1/global-metrics/quotes/latest'] = gm.status;
    out.global_metrics = {
      total_market_cap_usd: gm.data.quote.USD.total_market_cap,
      total_volume_24h_usd: gm.data.quote.USD.total_volume_24h,
      btc_dominance: gm.data.btc_dominance,
      eth_dominance: gm.data.eth_dominance,
      active_cryptocurrencies: gm.data.active_cryptocurrencies,
      active_exchanges: gm.data.active_exchanges,
      last_updated: gm.data.last_updated,
    };
    ok++;
    console.log('global-metrics ok: mcap', out.global_metrics.total_market_cap_usd);
  } catch (e) {
    out.errors['/v1/global-metrics/quotes/latest'] = e.message;
    console.error('global-metrics FAILED:', e.message);
  }

  if (ok === 0) {
    console.error('ALL endpoints failed — no snapshot written.');
    process.exit(1);
  }

  const json = JSON.stringify(out, null, 2);
  const dataDir = path.join(__dirname, '..', 'data');
  fs.mkdirSync(dataDir, { recursive: true });
  fs.writeFileSync(path.join(dataDir, 'latest.json'), json);
  fs.writeFileSync(path.join(__dirname, '..', 'public', 'latest.json'), json);
  console.log(`wrote data/latest.json + public/latest.json (${ok}/3 endpoints ok), total credit`, out.credit_count_total);
}

main().catch((e) => { console.error(e.message); process.exit(1); });
