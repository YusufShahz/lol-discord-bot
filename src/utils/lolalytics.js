// Primary matchup data source: lolalytics "mega" JSON API.
// One lightweight request per champion+lane, cached in memory for 24 hours.
// (u.gg remains as a secondary fallback in utils/ugg.js — it blocks
// datacenter TLS fingerprints, so we only use it when this fails.)

const CACHE_TTL_MS = 24 * 60 * 60 * 1000;
const cache = new Map(); // `${slug}|${lane}` -> { at, data }

const API = 'https://a1.lolalytics.com/mega/';
const HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 ' +
    '(KHTML, like Gecko) Chrome/124.0 Safari/537.36',
  Referer: 'https://lolalytics.com/',
};

async function fetchCounter(slug, lane, patch) {
  const params = new URLSearchParams({ ep: 'counter', c: slug, tier: 'emerald_plus' });
  if (lane) params.set('lane', lane);
  if (patch) params.set('patch', patch);

  const res = await fetch(`${API}?${params}`, { headers: HEADERS });
  if (!res.ok) return null;
  const body = await res.json();
  if (!body || body.status === 404 || !Array.isArray(body.counters)) return null;
  return body;
}

/**
 * Fetch counter matchups for a champion.
 *
 * @param {string[]} slugs slug candidates in order (e.g. ["monkeyking", "wukong"])
 * @param {string|null} lane "top" | "jungle" | "middle" | "bottom" | "support" | null
 * @param {string|null} patch e.g. "16.15" (retried without it when unavailable)
 * @returns {{ lane: string, lanes: object, counters: Array<{cid:number, vsWr:number, n:number, defaultLane:string}> } | null}
 *   vsWr is the champion's own win rate against that opponent.
 */
async function getMatchups(slugs, lane = null, patch = null) {
  for (const slug of slugs) {
    const key = `${slug}|${lane || ''}`;
    const hit = cache.get(key);
    if (hit && Date.now() - hit.at < CACHE_TTL_MS) return hit.data;

    try {
      let body = await fetchCounter(slug, lane, patch);
      if (!body && patch) body = await fetchCounter(slug, lane, null);
      if (!body) continue;

      const data = {
        lane: body.stats.lane,
        defaultLane: body.stats.defaultLane,
        lanes: body.stats.lanes || {},
        counters: body.counters,
      };
      cache.set(key, { at: Date.now(), data });
      return data;
    } catch {
      // try next slug
    }
  }
  return null;
}

module.exports = { getMatchups };
