# Now Showing

A companion web app for Jellyfin. Log in with your Jellyfin account and the
landing page shows what you're currently watching - the movie or TV episode
- along with its cast. For TV episodes, guest stars are called out
separately, with photos and a note on where else you might recognise them
from (their other credits in your own Jellyfin library, plus optional TMDB
enrichment for actors you don't otherwise have anything from).

Works as a normal responsive website on desktop and mobile, and can be
"added to home screen" on a phone like a native app (PWA).

## How it works

- **Backend** (`backend/`): Node.js + Express + TypeScript. Handles login by
  proxying your username/password straight to your Jellyfin server's own
  auth endpoint - this app never stores a Jellyfin password, only the
  short-lived access token Jellyfin issues, kept server-side against a
  signed session cookie. It also talks to TMDB (if configured) to enrich
  cast members with photos, bios, and other credits.
- **Frontend** (`frontend/`): React + Vite, built into static files that the
  backend serves directly - one container, one process.

Cast data (including guest stars) comes from Jellyfin's own item metadata.
Jellyfin only has guest star information for an episode if whatever
metadata provider you use (commonly the TheMovieDB plugin) scraped it when
the episode was added/refreshed - if a specific episode shows no cast, try
refreshing its metadata in Jellyfin first.

## Local development

```bash
# Terminal 1 - backend
cd backend
cp ../.env.example .env   # fill in JELLYFIN_URL, TMDB_API_KEY, SESSION_SECRET
npm install
npm run dev                # http://localhost:3000

# Terminal 2 - frontend
cd frontend
npm install
npm run dev                # http://localhost:5173, proxies /api to :3000
```

## Quick start (published image)

A pre-built multi-architecture image (amd64 + arm64, so it runs on a regular
server or a Raspberry Pi) is published to GitHub Container Registry via the
included Actions workflow (`.github/workflows/publish.yml`). If you just
want to run Now Showing against your own Jellyfin server without building
anything yourself:

1. Grab `docker-compose.example.yml` and `.env.example` from this repo.
2. Rename `docker-compose.example.yml` to `docker-compose.yml` and replace
   `ghcr.io/YOUR_GITHUB_USERNAME/YOUR_REPO:latest` with the actual published
   image (see the repo's Packages page for the exact name).
3. Copy `.env.example` to `.env` and fill in `JELLYFIN_URL`,
   `TMDB_API_KEY` (optional), and `SESSION_SECRET` (`openssl rand -hex 32`).
4. Start it:
   ```bash
   docker compose up -d
   ```
5. Visit `http://<host>:3000` (or wherever you've pointed a reverse proxy)
   and log in with your normal Jellyfin username and password.

This is exactly the same image and app as the homelab deployment below -
the only difference is pulling a pre-built image instead of building from
source.

## Deploying on the homelab (pi4-server02, same pattern as rtt-mcp-server)

This follows the same layout as your other hand-deployed services:
`~/docker/<name>/` on pi4-server02 (johimself.co.uk).

**Quickest path:** unzip this project on your Mac and run `./deploy.sh` from
inside it. It creates `.env` (with your TMDB key and a fresh session
secret), copies the project to pi4-server02 over `scp`, and runs
`docker compose up -d --build` there for you. Then just add the Nginx Proxy
Manager entry in step 4 below.

Manual steps, if you'd rather do it by hand (or `deploy.sh` doesn't fit your
setup):

1. Copy this whole project folder to pi4-server02, e.g.
   `~/docker/now-showing/`.
2. Create `.env` from `.env.example` and fill in:
   - `JELLYFIN_URL=https://jellyfin.johimself.co.uk` (Jellyfin's public
     hostname - works from anywhere and stays correct even if Jellyfin's
     internal IP/port changes. `http://192.168.0.5:8096`, the internal LAN
     address, also works and skips a hop through the reverse proxy, if
     you'd rather use that instead.)
   - `TMDB_API_KEY=` your TMDB key
   - `SESSION_SECRET=` output of `openssl rand -hex 32`
3. Build and start it:
   ```bash
   docker compose up -d --build
   ```
   The compose file joins the same Docker network as Nginx Proxy Manager
   (`ngnx-proxy-manager_default`) so NPM can reach it by container name -
   no host port needs to be published.
4. In Nginx Proxy Manager (`proxy.johimself.co.uk`), add a new Proxy Host:
   - Domain: `nowshowing.johimself.co.uk`
   - Forward to: `now-showing` (the container name) port `3000` - this works
     because both NPM and this container sit on the `ngnx-proxy-manager_default`
     Docker network. If NPM can't resolve the container name for some
     reason, the fallback is pi4-server02's LAN IP (`192.168.0.2`) with a
     published host port - uncomment the `ports:` line in
     `docker-compose.yml`, re-run `docker compose up -d`, then forward to
     `192.168.0.2:8420` instead.
   - Enable SSL (request a Let's Encrypt certificate, force SSL) to match
     your other services.
5. Visit `https://nowshowing.johimself.co.uk` and log in with your normal
   Jellyfin username and password.

Optional: add it to Uptime Kuma as an HTTP monitor against
`https://nowshowing.johimself.co.uk/api/health`, matching how your other
services are monitored.

## Environment variables

See `.env.example` for the full list with explanations. The only two that
are strictly required are `JELLYFIN_URL` and `SESSION_SECRET` - the app
still works without `TMDB_API_KEY`, it just falls back to showing only the
cast information already in your Jellyfin library.

## Notes / known limitations

- Sessions are kept in memory, so restarting the container logs everyone
  out (fine for a household app; easy to swap for a persisted store later
  if that becomes annoying).
- "Watch history" lists items Jellyfin has marked as played, most recent
  first - it's not a full replay log, just what's been watched.
- Guest star detection relies on Jellyfin's `GuestStar` person type, which
  in turn relies on your metadata provider having captured that
  distinction. Some providers only return a flat "Actor" list without a
  guest star/regular cast split - in that case everyone shows up under
  "Cast" rather than "Guest starring".
