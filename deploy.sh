#!/usr/bin/env bash
# Run this FROM YOUR MAC (not from this cloud session) after unzipping the
# project - it needs real SSH access to your homelab, which this script
# provides by running locally on your machine.
#
# What it does:
#   1. Creates .env (if missing) with your TMDB key and a fresh session secret
#   2. Copies this whole project to pi4-server02 under ~/docker/now-showing
#   3. Builds and starts the container there with `docker compose up -d --build`
#
# After it finishes, add the Nginx Proxy Manager entry described in README.md
# (nowshowing.johimself.co.uk -> now-showing:3000).

set -euo pipefail
cd "$(dirname "$0")"

REMOTE_HOST="jo@johimself.co.uk"
REMOTE_DIR="~/docker/now-showing"

if [ ! -f .env ]; then
  echo "Creating .env ..."
  cp .env.example .env
  SECRET=$(openssl rand -hex 32)
  # BSD sed (macOS) needs the '' after -i; this script is meant to run on your Mac.
  sed -i '' "s|^SESSION_SECRET=.*|SESSION_SECRET=${SECRET}|" .env
  sed -i '' "s|^TMDB_API_KEY=.*|TMDB_API_KEY=1c5be2c138f05de2ad341abbb25c6190|" .env
  echo "  -> .env created. JELLYFIN_URL defaults to http://192.168.0.5:8096 - edit .env now if that's wrong."
fi

echo "Creating ${REMOTE_DIR} on ${REMOTE_HOST} ..."
ssh "$REMOTE_HOST" "mkdir -p ${REMOTE_DIR}"

echo "Copying project files ..."
scp -rq \
  backend frontend Dockerfile docker-compose.yml .env .dockerignore README.md \
  "${REMOTE_HOST}:${REMOTE_DIR}/"

echo "Building and starting the container on ${REMOTE_HOST} ..."
ssh "$REMOTE_HOST" "cd ${REMOTE_DIR} && docker compose up -d --build"

echo
echo "Done. Check it's healthy with:"
echo "  ssh $REMOTE_HOST \"cd ${REMOTE_DIR} && docker compose logs --tail=50 now-showing\""
echo
echo "Then add the Nginx Proxy Manager entry (see README.md) before visiting"
echo "https://nowshowing.johimself.co.uk"
