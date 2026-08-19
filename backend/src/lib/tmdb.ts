import { config, tmdbEnabled } from "./config";

// Overridable for integration testing against a local mock server.
const TMDB_BASE = process.env.TMDB_BASE_URL ?? "https://api.themoviedb.org/3";
const IMAGE_BASE = process.env.TMDB_IMAGE_BASE_URL ?? "https://image.tmdb.org/t/p/w185";

export interface TmdbEnrichment {
  tmdbId: number;
  profileImageUrl: string | null;
  knownFor: string[]; // e.g. ["The Office (2005) as Dwight Schrute", ...]
  biography: string | null;
}

interface CacheEntry {
  value: TmdbEnrichment | null;
  expiresAt: number;
}

// Simple in-memory TTL cache keyed by "firstname lastname" (case-insensitive).
// Keeps us well under TMDB's rate limits for a household-sized app.
const cache = new Map<string, CacheEntry>();
const CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 1 week - cast info rarely changes

async function tmdbGet<T>(path: string, params: Record<string, string> = {}): Promise<T> {
  const qs = new URLSearchParams({ api_key: config.tmdbApiKey, ...params });
  const res = await fetch(`${TMDB_BASE}${path}?${qs.toString()}`);
  if (!res.ok) {
    throw new Error(`TMDB request failed: ${path} -> ${res.status}`);
  }
  return (await res.json()) as T;
}

interface TmdbSearchPersonResult {
  results: Array<{ id: number; name: string; profile_path: string | null; popularity: number }>;
}

interface TmdbPersonDetails {
  id: number;
  biography: string;
  combined_credits?: {
    cast: Array<{
      title?: string;
      name?: string; // TV shows use `name`, movies use `title`
      character?: string;
      release_date?: string;
      first_air_date?: string;
      popularity: number;
      media_type: string;
    }>;
  };
}

export async function enrichPerson(name: string): Promise<TmdbEnrichment | null> {
  if (!tmdbEnabled) return null;

  const cacheKey = name.trim().toLowerCase();
  const cached = cache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) return cached.value;

  try {
    const search = await tmdbGet<TmdbSearchPersonResult>("/search/person", {
      query: name,
    });
    const best = search.results?.sort((a, b) => b.popularity - a.popularity)[0];
    if (!best) {
      cache.set(cacheKey, { value: null, expiresAt: Date.now() + CACHE_TTL_MS });
      return null;
    }

    const details = await tmdbGet<TmdbPersonDetails>(`/person/${best.id}`, {
      append_to_response: "combined_credits",
    });

    const knownFor = (details.combined_credits?.cast ?? [])
      .sort((a, b) => b.popularity - a.popularity)
      .slice(0, 5)
      .map((c) => {
        const title = c.title ?? c.name ?? "Unknown title";
        const year = (c.release_date ?? c.first_air_date ?? "").slice(0, 4);
        const role = c.character ? ` as ${c.character}` : "";
        return `${title}${year ? ` (${year})` : ""}${role}`;
      });

    const enrichment: TmdbEnrichment = {
      tmdbId: best.id,
      profileImageUrl: best.profile_path ? `${IMAGE_BASE}${best.profile_path}` : null,
      knownFor,
      biography: details.biography || null,
    };

    cache.set(cacheKey, { value: enrichment, expiresAt: Date.now() + CACHE_TTL_MS });
    return enrichment;
  } catch (err) {
    console.error(`TMDB enrichment failed for "${name}":`, err);
    return null;
  }
}
