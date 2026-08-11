#!/usr/bin/env bash
# lol-bot server bootstrap for Oracle Cloud "Always Free" (Ubuntu 24.04 ARM64)
# Run once on a fresh VM:  bash setup.sh
set -euo pipefail

echo "==> Updating system packages"
sudo apt-get update -y
sudo apt-get upgrade -y

echo "==> Installing Node.js 22 LTS (NodeSource, ARM64 build)"
if ! command -v node >/dev/null 2>&1; then
  curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
  sudo apt-get install -y nodejs
fi

echo "==> Installing git and pm2"
sudo apt-get install -y git
sudo npm install -g pm2

echo
echo "==> Done. Versions:"
node -v
npm -v
pm2 -v

echo
echo "Next steps:"
echo "  1. Get the code:   git clone <your-repo-url> lol-bot   (or upload with scp)"
echo "  2. cd lol-bot && npm install"
echo "  3. cp .env.example .env && nano .env   (fill in your tokens)"
echo "  4. npm run deploy                       (registers slash commands)"
echo "  5. pm2 start src/index.js --name lol-bot"
echo "  6. pm2 save && pm2 startup              (run the sudo command it prints)"
