const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { loadChampions, findChampion, championIconUrl, uggSlug } = require('../riot/champions');
const { getMatchups } = require('../utils/lolalytics');
const { getCounters } = require('../utils/ugg');

const LIST_SIZE = 5;
const MIN_GAMES = 200; // ignore tiny-sample matchups

const LANES = [
  { name: 'Top', value: 'top' },
  { name: 'Jungle', value: 'jungle' },
  { name: 'Mid', value: 'middle' },
  { name: 'ADC', value: 'bottom' },
  { name: 'Support', value: 'support' },
];
const LANE_LABELS = Object.fromEntries(LANES.map((l) => [l.value, l.name]));

function matchupLine(name, winRate, games) {
  return `**${name}** — ${winRate.toFixed(1)}% WR (${games.toLocaleString()} games)`;
}

module.exports = {
  data: new SlashCommandBuilder()
    .setName('counter')
    .setDescription('Show counter matchups and tips for a champion')
    .addStringOption((opt) =>
      opt
        .setName('champion')
        .setDescription('Champion name (e.g. Yasuo, Cho\'Gath, Aurelion Sol)')
        .setRequired(true)
    )
    .addStringOption((opt) =>
      opt
        .setName('lane')
        .setDescription("Lane for matchup data (default: the champion's most-played lane)")
        .addChoices(...LANES)
    ),

  async execute(interaction) {
    const query = interaction.options.getString('champion');
    const requestedLane = interaction.options.getString('lane');

    await interaction.deferReply();

    const champData = await loadChampions();
    const champ = findChampion(champData, query);
    if (!champ) {
      return interaction.editReply(
        `❌ Could not find a champion named **${query}**. Check the spelling.`
      );
    }

    const patch = champData.version.split('.').slice(0, 2).join('.'); // "16.15.1" -> "16.15"

    const embed = new EmbedBuilder()
      .setTitle(`${champ.name}, ${champ.title}`)
      .setThumbnail(championIconUrl(champData, champ))
      .setColor(0xc8aa6e) // League gold
      .setTimestamp();

    // Slug candidates: e.g. Wukong's Data Dragon id is "MonkeyKing",
    // so try the id first and the plain name as a fallback.
    const nameSlug = champ.name.toLowerCase().replace(/[^a-z0-9]/g, '');
    const slugs = [...new Set([uggSlug(champ), nameSlug])];

    // Primary source: lolalytics JSON API (our champ's WR vs each opponent).
    // Fallback: u.gg (opponent's WR vs our champ — invert to match).
    let matchups = null; // unified: [{ name, winRate (our champ's), games }]
    let source = null;
    let lane = requestedLane;

    const data = await getMatchups(slugs, requestedLane, patch);
    if (data) {
      if (!lane) lane = data.defaultLane;

      // Keep opponents that actually belong to this lane and have a
      // meaningful sample; relax the lane filter if it gets too strict.
      let pool = data.counters.filter((c) => c.n >= MIN_GAMES && c.defaultLane === lane);
      if (pool.length < LIST_SIZE * 2) {
        pool = data.counters.filter((c) => c.n >= MIN_GAMES);
      }

      matchups = pool.map((c) => {
        const enemy = champData.byId[String(c.cid)];
        return {
          name: enemy ? enemy.name : `Champion #${c.cid}`,
          winRate: c.vsWr,
          games: c.n,
        };
      });
      source = 'lolalytics.com';
    } else {
      const ugg = await getCounters(slugs);
      if (ugg) {
        matchups = ugg.map((m) => ({
          name: m.name,
          winRate: 100 - m.winRate, // u.gg lists the opponent's WR
          games: m.games,
        }));
        source = 'u.gg';
      }
    }

    const laneLabel = LANE_LABELS[lane] || lane;

    if (matchups && matchups.length) {
      // Never let the two lists overlap on small samples (off-role lanes).
      const k = Math.min(LIST_SIZE, Math.floor(matchups.length / 2));
      const worst = [...matchups].sort((a, b) => a.winRate - b.winRate).slice(0, k);
      const best = [...matchups].sort((a, b) => b.winRate - a.winRate).slice(0, k);

      if (k >= 1) {
        embed.addFields(
          {
            name: `❌ Worst ${laneLabel} matchups for ${champ.name}`,
            value: worst.map((m) => matchupLine(m.name, m.winRate, m.games)).join('\n'),
          },
          {
            name: `✅ Best ${laneLabel} matchups for ${champ.name}`,
            value: best.map((m) => matchupLine(m.name, m.winRate, m.games)).join('\n'),
          }
        );
      }
      embed.addFields({
        name: '🔗 Full stats & builds',
        value:
          `[Counters](https://lolalytics.com/lol/${slugs[0]}/counters/?lane=${lane}) · ` +
          `[Build & runes](https://u.gg/lol/champions/${slugs[0]}/build)`,
      });
      embed.setFooter({
        text: `${champ.name}'s win rate vs each champion · data: ${source} · Emerald+ · patch ${patch}`,
      });
    } else {
      embed.addFields({
        name: '🔗 Stats & builds',
        value: `[u.gg champion page](https://u.gg/lol/champions/${slugs[0]}/build)`,
      });
      embed.setFooter({ text: 'Live matchup data unavailable right now — showing tips only' });
    }

    if (champ.enemytips && champ.enemytips.length) {
      embed.addFields({
        name: `💡 Playing against ${champ.name}`,
        value: champ.enemytips.map((t) => `• ${t}`).join('\n').slice(0, 1024),
      });
    }

    return interaction.editReply({ embeds: [embed] });
  },
};
