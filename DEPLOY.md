# Deploying lol-bot to Oracle Cloud (Always Free — runs 24/7 forever)

Total time: ~30–45 minutes. Cost: $0 (a credit/debit card is needed once for
identity verification — it is not charged).

What you'll end up with: an Ubuntu VM that runs the bot 24/7, auto-restarts it
if it crashes, and starts it automatically after reboots.

---

## Step 1 — Create the Oracle Cloud account

1. Go to <https://www.oracle.com/cloud/free/> → **Start for free**.
2. Sign up. You'll need a credit/debit card for verification (small temporary
   hold, refunded — not a charge).
3. **Home region:** choose carefully, it cannot be changed later. Pick one
   close to you; if you hit "out of capacity" errors in Step 2, it helps to
   have picked a less busy region (e.g. avoid the most popular ones like
   Ashburn/Frankfurt if you can).
4. When signup finishes, log in to the Oracle Cloud console.

> If your account creation is rejected (happens sometimes), retry with a
> different card or contact Oracle support — there's no appeal form, sadly.

## Step 2 — Create the free VM

1. Console → **Compute** → **Instances** → **Create instance**.
2. **Name:** `lol-bot`
3. **Image:** click *Change image* → **Canonical Ubuntu 24.04** (aarch64).
4. **Shape:** click *Change shape* → **Ampere** → **VM.Standard.A1.Flex**.
   Set **1 OCPU** and **6 GB RAM** (way more than the bot needs; up to
   4 OCPU / 24 GB is free if you want).
5. **Networking:** leave defaults (it creates a VCN with a public IP).
   Make sure **"Assign a public IPv4 address"** is selected.
6. **Add SSH keys:** choose *Generate a key pair for me* → **Save Private Key**
   (keep this `.key` file safe — it's your only way in).
7. Click **Create**. Wait ~1 minute until the instance shows **RUNNING**.
8. Copy the **Public IPv4 address** shown on the instance page.

> ⚠️ "Out of capacity for shape VM.Standard.A1.Flex"? Common in busy regions.
> Try: a different availability domain (edit at the top of the form), a smaller
> shape (1 OCPU / 6 GB instead of more), or just retry later — capacity frees
> up constantly.

## Step 3 — SSH into the VM

On your Windows PC, open **PowerShell**:

```powershell
ssh -i C:\path\to\your-private-key.key ubuntu@YOUR_VM_IP
```

(replace the key path and IP). Answer `yes` to the fingerprint prompt.

If you get "permissions are too open" errors with the key, either use
PowerShell's `icacls` to lock it down, or use Windows' built-in
**OpenSSH** from an elevated prompt — Oracle's docs cover this; the simplest
fix is usually:

```powershell
icacls C:\path\to\your-private-key.key /inheritance:r /grant:r "$env:USERNAME:R"
```

## Step 4 — Install Node.js and friends (one command)

On the VM:

```bash
curl -fsSL https://raw.githubusercontent.com/YOUR_GITHUB_USER/YOUR_REPO/main/deploy/oracle/setup.sh -o setup.sh
bash setup.sh
```

(If you don't put the code on GitHub — see Step 5 — you can type out the few
commands in `setup.sh` by hand instead: install Node 22, git, pm2.)

## Step 5 — Get the bot code onto the VM

**Option A — GitHub (recommended, makes updates easy):**

```bash
git clone https://github.com/YOUR_GITHUB_USER/YOUR_REPO.git lol-bot
cd lol-bot
```

Push the project from your PC first if you haven't:
`git init` → `git add .` → commit → create repo on github.com → push.
(`.env` is gitignored, so your tokens stay safe.)

**Option B — direct upload with scp** (run from PowerShell on your PC):

```powershell
scp -i C:\path\to\key.key -r C:\Users\capti\Documents\Projects\Discord-bots\lol-bot ubuntu@YOUR_VM_IP:/home/ubuntu/
```

(skip the `node_modules` folder if scp is slow — it gets rebuilt in Step 6.)

## Step 6 — Configure and start

On the VM, inside `~/lol-bot`:

```bash
npm install
cp .env.example .env
nano .env          # paste your DISCORD_TOKEN, DISCORD_CLIENT_ID,
                   # DISCORD_GUILD_ID and RIOT_API_KEY, then Ctrl+O, Enter, Ctrl+X
npm run deploy     # register slash commands from the VM (once)
pm2 start src/index.js --name lol-bot
pm2 save
pm2 startup        # prints a sudo command — copy-paste and run it
```

Check it's alive:

```bash
pm2 status
pm2 logs lol-bot   # you should see "Logged in as YourBot#1234"
```

Now test `/rank`, `/live` and `/counter` in Discord. 🎉

> Prefer systemd over pm2? `deploy/oracle/lol-bot.service` is included —
> instructions are in the comments at the top of that file.

## Step 7 — Updating the bot later

One command (from the project folder on the VM):

```bash
bash deploy/oracle/update.sh
```

It pulls the latest code, reinstalls dependencies or re-registers slash
commands only when those files changed, and restarts the bot.

Or manually:

```bash
ssh -i key.key ubuntu@YOUR_VM_IP
cd lol-bot
git pull               # or scp the changed files again
npm install            # only if package.json changed
pm2 restart lol-bot
```

(After changing slash-command definitions, also run `npm run deploy` once.)

---

## Important notes

### Riot API key (the big one)
Your **development key expires every 24 hours** — the bot will start failing
`/rank` and `/live` daily until you apply for a **production key** at
<https://developer.riotgames.com/> (Register a product/project, describe the
bot, wait for approval — typically days to a few weeks). Until then, you can
refresh the key by editing `.env` and running `pm2 restart lol-bot`.

### Oracle reclaiming "idle" free VMs
Oracle may reclaim Always Free instances that are *completely* idle for 7 days
(low CPU **and** low network). A connected Discord bot holds a live websocket
with constant heartbeats, which normally counts as activity — just don't stop
the bot for a week straight. If Oracle emails you about reclamation, log in
and restart the instance.

### Firewall
Nothing to configure — the bot only makes **outbound** connections (Discord,
Riot, lolalytics). No inbound ports needed besides SSH (22), which is open
by default.

### Useful commands
```bash
pm2 logs lol-bot      # live logs
pm2 restart lol-bot   # restart
pm2 monit             # CPU/RAM dashboard
df -h                 # disk space
free -h               # memory
```
