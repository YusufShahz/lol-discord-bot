const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { config } = require('../config');
const { regionChoices, getRegion } = require('../riot/regions');
const api = require('../riot/api');
const { loadChampions, profileIconUrl } = require('../riot/champions');
const { parseRiotId } = require('../utils/riotId');
const { tierEmoji, tierColor, rankTitle, winRate } = require('../utils/format');

const QUEUE_LABELS = {
  RANKED_SOLO_5x5: 'Solo/Duo',
  RANKED_FLEX_SR: 'Flex',
};

module.exports = {
  data: new SlashCommandBuilder()
    .setName('rank')
    .setDescription("Look up a player's rank and season stats")
    .addStringOption((opt) =>
      opt
        .setName('riot-id')
        .setDescription('Riot ID in the format Name#TAG (e.g. Faker#KR1)')
        .setRequired(true)
    )
    .addStringOption((opt) =>
      opt
        .setName('region')
        .setDescription(`Server region (default: ${config.defaultRegion})`)
        .addChoices(...regionChoices)
    ),

  async execute(interaction) {
    const riotId = interaction.options.getString('riot-id');
    const regionKey = interaction.options.getString('region') || config.defaultRegion;
    const region = getRegion(regionKey);

    const parsed = parseRiotId(riotId);
    if (!parsed) {
      return interaction.reply({
        content: '❌ Invalid Riot ID. Use the format `Name#TAG` (e.g. `Faker#KR1`).',
        ephemeral: true,
      });
    }

    await interaction.deferReply();

    const account = await api.getAccountByRiotId(parsed.gameName, parsed.tagLine, region.route);
    if (!account) {
      return interaction.editReply(
        `❌ Could not find **${parsed.gameName}#${parsed.tagLine}** in **${region.label}**. ` +
          'Double-check the spelling and region.'
      );
    }

    const [summoner, entries, champData] = await Promise.all([
      api.getSummonerByPuuid(region.platform, account.puuid),
      api.getRankedEntries(region.platform, account.puuid),
      loadChampions(),
    ]);

    const embed = new EmbedBuilder()
      .setTitle(`${account.gameName}#${account.tagLine}`)
      .setDescription(`Level ${summoner ? summoner.summonerLevel : '?'} · ${region.label}`)
      .setTimestamp();

    if (summoner) {
      embed.setThumbnail(profileIconUrl(champData, summoner.profileIconId));
    }

    let topTier = null;
    const tierOrder = [
      'CHALLENGER', 'GRANDMASTER', 'MASTER', 'DIAMOND', 'EMERALD',
      'PLATINUM', 'GOLD', 'SILVER', 'BRONZE', 'IRON',
    ];

    for (const [queueType, label] of Object.entries(QUEUE_LABELS)) {
      const entry = entries.find((e) => e.queueType === queueType);
      if (!entry) {
        embed.addFields({ name: label, value: 'Unranked', inline: true });
        continue;
      }

      const wr = winRate(entry.wins, entry.losses);
      embed.addFields({
        name: label,
        value:
          `${tierEmoji(entry.tier)} **${rankTitle(entry)}** · ${entry.leaguePoints} LP\n` +
          `${entry.wins}W ${entry.losses}L (${wr.toFixed(1)}% WR)`,
        inline: true,
      });

      const rankIdx = tierOrder.indexOf(entry.tier);
      if (topTier === null || rankIdx < tierOrder.indexOf(topTier)) topTier = entry.tier;
    }

    embed.setColor(tierColor(topTier));
    return interaction.editReply({ embeds: [embed] });
  },
};
