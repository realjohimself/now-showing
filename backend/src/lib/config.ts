import "dotenv/config";

function required(name: string, fallback?: string): string {
  const val = process.env[name] ?? fallback;
  if (val === undefined) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return val;
}

export const config = {
  port: parseInt(process.env.PORT ?? "3000", 10),
  jellyfinUrl: required("JELLYFIN_URL", "http://localhost:8096").replace(/\/+$/, ""),
  tmdbApiKey: process.env.TMDB_API_KEY ?? "",
  sessionSecret: required("SESSION_SECRET", "change-me-in-production"),
  // Identifies this app to Jellyfin - shows up in Jellyfin's "My Devices" admin screen
  appName: "Jellyfin Watch Companion",
  appVersion: "1.0.0",
  deviceId: "jellyfin-watch-companion-server",
  // Cookie lifetime for a login session (7 days)
  sessionTtlMs: 7 * 24 * 60 * 60 * 1000,
  isProduction: process.env.NODE_ENV === "production",
};

export const tmdbEnabled = config.tmdbApiKey.length > 0;
