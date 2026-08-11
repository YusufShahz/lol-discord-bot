// Riot routing: "platform" hosts gameplay APIs (summoner, league, spectator),
// "route" hosts account/match APIs.
const REGIONS = {
  na:   { platform: 'na1',  route: 'americas', label: 'NA (North America)' },
  euw:  { platform: 'euw1', route: 'europe',   label: 'EUW (Europe West)' },
  eune: { platform: 'eun1', route: 'europe',   label: 'EUNE (Europe Nordic & East)' },
  kr:   { platform: 'kr',   route: 'asia',     label: 'KR (Korea)' },
  br:   { platform: 'br1',  route: 'americas', label: 'BR (Brazil)' },
  jp:   { platform: 'jp1',  route: 'asia',     label: 'JP (Japan)' },
  lan:  { platform: 'la1',  route: 'americas', label: 'LAN (Latin America North)' },
  las:  { platform: 'la2',  route: 'americas', label: 'LAS (Latin America South)' },
  oce:  { platform: 'oc1',  route: 'sea',      label: 'OCE (Oceania)' },
  tr:   { platform: 'tr1',  route: 'europe',   label: 'TR (Turkey)' },
  ru:   { platform: 'ru',   route: 'europe',   label: 'RU (Russia)' },
  ph:   { platform: 'ph2',  route: 'sea',      label: 'PH (Philippines)' },
  sg:   { platform: 'sg2',  route: 'sea',      label: 'SG (Singapore/Malaysia)' },
  th:   { platform: 'th2',  route: 'sea',      label: 'TH (Thailand)' },
  tw:   { platform: 'tw2',  route: 'sea',      label: 'TW (Taiwan)' },
  vn:   { platform: 'vn2',  route: 'sea',      label: 'VN (Vietnam)' },
};

const regionChoices = Object.entries(REGIONS).map(([value, r]) => ({
  name: r.label,
  value,
}));

function getRegion(key) {
  return REGIONS[(key || '').toLowerCase()] || null;
}

module.exports = { REGIONS, regionChoices, getRegion };
