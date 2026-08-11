# LoL Community Discord Bot

A Discord bot for a League of Legends community with three commands:

| Command | What it does |
|---|---|
| `/rank <Name#TAG> [region]` | Current rank, LP, win/loss and win rate for Solo/Duo and Flex |
| `/live <Name#TAG> [region]` | Whether the player is in a match right now — mode, duration, both teams, bans |
| `/counter <champion>` | Worst/best matchups with win rates, counter-pick tips, links to builds |

## Setup (about 10 minutes)

### 1. Create the Discord application

1. Go to the [Discord Developer Portal](https://discord.com/developers/applications) → **New Application**.
2. In **Bot** → click **Reset Token** and copy the token.
3. Invite the bot to your server with this URL (replace `YOUR_CLIENT_ID` with the
   **Application ID** from the General Information page):

   ```
   https://discord.com/oauth2/authorize?client_id=YOUR_CLIENT_ID&scope=bot%20applications.commands&permissions=18432
   ```

   (`18432` = Send Messages + Embed Links, the minimum this bot needs.)

### 2. Get a Riot API key

1. Sign in at <https://developer.riotgames.com/>.
2. Copy the **development API key** from the dashboard.

> ⚠️ Dev keys expire every **24 hours**. Fine for testing; for a permanent bot,
> register your project on the same dashboard to get a production key.

### 3. Configure

```bash
cp .env.example .env
```

Fill in `.env`:

- `DISCORD_TOKEN` — from step 1
- `DISCORD_CLIENT_ID` — Application ID from step 1
- `DISCORD_GUILD_ID` — your server ID (enable Discord **Settings → Advanced → Developer Mode**, then right-click your server → **Copy Server ID**). Commands appear instantly with this set; leave blank for global registration (up to 1 hour delay).
- `RIOT_API_KEY` — from step 2
- `DEFAULT_REGION` — e.g. `na`, `euw`, `kr`

### 4. Run

```bash
npm install
npm run deploy   # registers the slash commands (re-run after adding/changing commands)
npm start        # starts the bot
```

The bot must stay running to respond — on your PC, a spare server, or a host
like Railway/Fly.io/a Raspberry Pi.

## Usage examples

```
/rank riot-id: Faker#KR1 region: KR (Korea)
/live riot-id: SomeFriend#NA1
/counter champion: Yasuo
```

Region defaults to `DEFAULT_REGION` from `.env`, so your members can usually skip it.

## Notes

- Rank and live-game data come from the official Riot Games API.
- Counter matchup stats come from lolalytics (primary) and u.gg (fallback),
  cached for 24 hours. These are community stat sites, not Riot data sources.
- The bot self-throttles Riot requests and retries on rate limits, so command
  spam won't get your key banned.

## Legal

This is a personal fan project for a private Discord community. It is **not
affiliated with, endorsed by, or partnered with Riot Games**. Champion names
and icons are used under Riot's policy allowing game art assets in community
projects (official Riot/League logos are not used). The API key is stored
locally in a gitignored `.env` file and never committed or shared.

lol-bot isn't endorsed by Riot Games and doesn't reflect the views or opinions
of Riot Games or anyone officially involved in producing or managing League of
Legends. League of Legends and Riot Games are trademarks or registered
trademarks of Riot Games, Inc. League of Legends © Riot Games, Inc.

## Project structure

```
src/
  index.js            bot entry point
  deploy-commands.js  slash-command registration
  commands/           /rank, /live, /counter
  riot/               Riot API client, regions, champion data, queue names
  utils/              Riot ID parsing, formatting, u.gg matchup scraper
```
