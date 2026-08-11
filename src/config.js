require('dotenv').config();

const config = {
  discordToken: process.env.DISCORD_TOKEN,
  clientId: process.env.DISCORD_CLIENT_ID,
  guildId: process.env.DISCORD_GUILD_ID || null,
  riotApiKey: process.env.RIOT_API_KEY,
  defaultRegion: (process.env.DEFAULT_REGION || 'na').toLowerCase(),
};

function validate(forLogin = true) {
  const missing = [];
  if (!config.discordToken) missing.push('DISCORD_TOKEN');
  if (!config.clientId) missing.push('DISCORD_CLIENT_ID');
  if (!config.riotApiKey) missing.push('RIOT_API_KEY');
  if (missing.length) {
    throw new Error(
      `Missing required environment variables: ${missing.join(', ')}.\n` +
        'Copy .env.example to .env and fill in the values.'
    );
  }
}

module.exports = { config, validate };
