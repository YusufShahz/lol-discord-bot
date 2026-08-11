#!/usr/bin/env bash
# One-command bot update. Run on the VM from the project folder:
#   bash deploy/oracle/update.sh
set -euo pipefail
cd "$(dirname "$0")/../.."   # project root

echo "==> Pulling latest code"
git pull

if git diff --name-only HEAD@{1} HEAD 2>/dev/null | grep -q 'package.json'; then
  echo "==> package.json changed — reinstalling dependencies"
  npm install
fi

if git diff --name-only HEAD@{1} HEAD 2>/dev/null | grep -q 'src/commands/'; then
  echo "==> Commands changed — re-registering slash commands"
  npm run deploy
fi

echo "==> Restarting bot"
pm2 restart lol-bot
pm2 logs lol-bot --lines 5 --nostream
