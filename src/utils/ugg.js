// Counter matchup data scraped from u.gg's server-rendered counter pages.
// Riot's own API does not expose matchup win rates, so this is the standard
// community data source. Cached in memory for 6 hours per champion.

const CACHE_TTL_MS = 6 * 60 * 60 * 1000;
const cache = new Map(); // slug -> { at, data }

const ENTRY_RE =
  /<a class="flex items-center p-\[12px\][^>]*?href="\/lol\/champions\/([^/"]+)\/build"[^>]*?>(.*?)<\/a>/gs;
const TEXT_RE = /^(.*?)\s+([\d.]+)% WR\s+([\d,]+) games$/;

/**
 * Parse a u.gg counter page into a list of matchups:
 * [{ slug, name, winRate, games }] sorted by win rate descending.
 * winRate is the listed champion's WR against the page's champion.
 */
function parseCounters(html) {
  const seen = new Set();
  const results = [];

  for (const match of html.matchAll(ENTRY_RE)) {
    const slug = match[1];
    const text = match[2]
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    const parsed = text.match(TEXT_RE);
    if (!parsed) continue;
    if (seen.has(slug)) continue;
    seen.add(slug);

    results.push({
      slug,
      name: parsed[1].trim(),
      winRate: Number(parsed[2]),
      games: Number(parsed[3].replace(/,/g, '')),
    });
  }

  results.sort((a, b) => b.winRate - a.winRate);
  return results;
}

/**
 * Fetch matchups for a champion.
 * @param {string[]} slugs slugs to try in order (e.g. ["monkeyking", "wukong"])
 * @returns matchups array, or null when u.gg could not be parsed
 */
async function getCounters(slugs) {
  for (const slug of slugs) {
    const hit = cache.get(slug);
    if (hit && Date.now() - hit.at < CACHE_TTL_MS) return hit.data;

    try {
      const res = await fetch(`https://u.gg/lol/champions/${slug}/counter`, {
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 ' +
            '(KHTML, like Gecko) Chrome/124.0 Safari/537.36',
        },
      });
      if (!res.ok) continue;
      const html = await res.text();
      const data = parseCounters(html);
      if (data.length === 0) continue;
      cache.set(slug, { at: Date.now(), data });
      return data;
    } catch {
      // try next slug
    }
  }
  return null;
}

module.exports = { parseCounters, getCounters };
