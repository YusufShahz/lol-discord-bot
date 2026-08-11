const { riotFetch } = require('./client');

const accountHost = (route) => `https://${route}.api.riotgames.com`;
const platformHost = (platform) => `https://${platform}.api.riotgames.com`;

/** Riot account-v1: Riot ID ("Name#TAG") -> { puuid, gameName, tagLine } */
function getAccountByRiotId(gameName, tagLine, route) {
  return riotFetch(
    `${accountHost(route)}/riot/account/v1/accounts/by-riot-id/` +
      `${encodeURIComponent(gameName)}/${encodeURIComponent(tagLine)}`
  );
}

/** summoner-v4: puuid -> { profileIconId, summonerLevel, ... } */
function getSummonerByPuuid(platform, puuid) {
  return riotFetch(`${platformHost(platform)}/lol/summoner/v4/summoners/by-puuid/${puuid}`);
}

/** league-v4: puuid -> ranked entries (solo/duo, flex) */
async function getRankedEntries(platform, puuid) {
  const entries = await riotFetch(
    `${platformHost(platform)}/lol/league/v4/entries/by-puuid/${puuid}`
  );
  return entries || [];
}

/** spectator-v5: puuid -> live game info, or null when not in game */
function getActiveGame(platform, puuid) {
  return riotFetch(
    `${platformHost(platform)}/lol/spectator/v5/active-games/by-summoner/${puuid}`
  );
}

module.exports = {
  getAccountByRiotId,
  getSummonerByPuuid,
  getRankedEntries,
  getActiveGame,
};
