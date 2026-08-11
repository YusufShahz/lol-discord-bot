const TIER_EMOJI = {
  IRON: '⬛',
  BRONZE: '🟫',
  SILVER: '⬜',
  GOLD: '🟨',
  PLATINUM: '🟩',
  EMERALD: '💚',
  DIAMOND: '💎',
  MASTER: '🟪',
  GRANDMASTER: '🟥',
  CHALLENGER: '👑',
};

const TIER_COLOR = {
  IRON: 0x51484a,
  BRONZE: 0x8c523a,
  SILVER: 0x80989d,
  GOLD: 0xcd8837,
  PLATINUM: 0x4e9996,
  EMERALD: 0x2ecc71,
  DIAMOND: 0x576bce,
  MASTER: 0x9b59b6,
  GRANDMASTER: 0xe74c3c,
  CHALLENGER: 0xf4c874,
};

const APEX_TIERS = new Set(['MASTER', 'GRANDMASTER', 'CHALLENGER']);

function tierEmoji(tier) {
  return TIER_EMOJI[tier] || '⚪';
}

function tierColor(tier) {
  return TIER_COLOR[tier] || 0x3498db;
}

/** "GOLD II" style; apex tiers have no division. */
function rankTitle(entry) {
  return APEX_TIERS.has(entry.tier)
    ? capitalize(entry.tier)
    : `${capitalize(entry.tier)} ${entry.rank}`;
}

function capitalize(str) {
  return str.charAt(0) + str.slice(1).toLowerCase();
}

function winRate(wins, losses) {
  const total = wins + losses;
  return total === 0 ? 0 : (wins / total) * 100;
}

/** ms -> "12m 34s" */
function formatDuration(ms) {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const min = Math.floor(totalSec / 60);
  const sec = totalSec % 60;
  return `${min}m ${String(sec).padStart(2, '0')}s`;
}

module.exports = {
  tierEmoji,
  tierColor,
  rankTitle,
  winRate,
  formatDuration,
};
