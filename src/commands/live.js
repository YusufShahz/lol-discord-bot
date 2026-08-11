const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { config } = require('../config');
const { regionChoices, getRegion } = require('../riot/regions');
const api = require('../riot/api');
const { loadChampions } = require('../riot/champions');
const { queueName } = require('../riot/queues');
const { parseRiotId } = require('../utils/riotId');
const { formatDuration } = require('../utils/format');

const MAX_FIELD = 1024;

function teamLines(participants, teamId, champData, highlightPuuid) {
  return participants
    .filter((p) => p.teamId === teamId)
    .map((p) => {
      const champ = champData.byId[String(p.championId)];
      const champName = champ ? champ.name : `Champion #${p.championId}`;
      const name = p.riotId || 'Unknown player';
      return p.puuid === highlightPuuid
        ? `🔍 **${champName}** — ${name}`
        : `${champName} — ${name}`;
    });
}

function banLine(bans, teamId, champData) {
  const names = bans
    .filter((b) => b.teamId === teamId)
    .map((b) => {
      const champ = champData.byId[String(b.championId)];
      return champ ? champ.name : null;
    })
    .filter(Boolean);
  return names.length ? names.join(', ') : 'None';
}

function fitField(lines) {
  let out = '';
  for (const line of lines) {
    if ((out + line + '\n').length > MAX_FIELD) return out + '…';
    out += line + '\n';
  }
  return out.trim() || 'Unknown';
}

module.exports = {
  data: new SlashCommandBuilder()
    .setName('live')
    .setDescription('Check if a player is in a live match right now')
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

    const game = await api.getActiveGame(region.platform, account.puuid);
    if (!game) {
      return interaction.editReply(
        `💤 **${account.gameName}#${account.tagLine}** is not in a match right now.`
      );
    }

    const champData = await loadChampions();
    const mode = queueName(game.gameQueueConfigId, game.gameMode);
    const duration = formatDuration(Date.now() - game.gameStartTime);

    const embed = new EmbedBuilder()
      .setTitle(`🔴 ${account.gameName}#${account.tagLine} is in game!`)
      .setDescription(`**${mode}** · running for ${duration} · ${region.label}`)
      .setColor(0xe74c3c)
      .setTimestamp()
      .addFields(
        {
          name: '🔵 Blue Team',
          value: fitField(teamLines(game.participants, 100, champData, account.puuid)),
          inline: true,
        },
        {
          name: '🔴 Red Team',
          value: fitField(teamLines(game.participants, 200, champData, account.puuid)),
          inline: true,
        },
        {
          name: '🚫 Blue Bans',
          value: banLine(game.bannedChampions || [], 100, champData).slice(0, MAX_FIELD),
          inline: true,
        },
        {
          name: '🚫 Red Bans',
          value: banLine(game.bannedChampions || [], 200, champData).slice(0, MAX_FIELD),
          inline: true,
        }
      );

    return interaction.editReply({ embeds: [embed] });
  },
};
