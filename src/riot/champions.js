// Champion static data from Data Dragon (no API key required).
// Cached in memory after the first load.

let cache = null;

async function loadChampions() {
  if (cache) return cache;

  const versions = await (
    await fetch('https://ddragon.leagueoflegends.com/api/versions.json')
  ).json();
  const version = versions[0];

  const payload = await (
    await fetch(`https://ddragon.leagueoflegends.com/cdn/${version}/data/en_US/champion.json`)
  ).json();

  const byId = {}; // numeric champion key (as string) -> champ
  const normalized = {}; // normalized name/id -> champ

  for (const champ of Object.values(payload.data)) {
    byId[champ.key] = champ;
    normalized[normalize(champ.id)] = champ;
    normalized[normalize(champ.name)] = champ;
  }

  cache = { version, byId, normalized, all: Object.values(payload.data) };
  return cache;
}

function normalize(str) {
  return String(str).toLowerCase().replace(/[^a-z0-9]/g, '');
}

/** Fuzzy-ish lookup: "yasuo", "Yasuo", "cho gath", "Cho'Gath" all work. */
function findChampion(data, query) {
  return data.normalized[normalize(query)] || null;
}

function championIconUrl(data, champ) {
  return `https://ddragon.leagueoflegends.com/cdn/${data.version}/img/champion/${champ.id}.png`;
}

function profileIconUrl(data, iconId) {
  return `https://ddragon.leagueoflegends.com/cdn/${data.version}/img/profileicon/${iconId}.png`;
}

/** Slug used by u.gg URLs: lowercase id ("AurelionSol" -> "aurelionsol"). */
function uggSlug(champ) {
  return champ.id.toLowerCase();
}

module.exports = {
  loadChampions,
  findChampion,
  championIconUrl,
  profileIconUrl,
  uggSlug,
};
