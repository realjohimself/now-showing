export interface WatchItem {
  id: string;
  type: string;
  title: string;
  seriesId: string | null;
  seriesName: string | null;
  seasonNumber: number | null;
  episodeNumber: number | null;
  year: number | null;
  overview: string | null;
  progressPercent: number | null;
  lastPlayedDate: string | null;
  posterUrl: string | null;
  backdropUrl: string | null;
}

export interface CastMember {
  id: string;
  name: string;
  role: string | null;
  isGuestStar: boolean;
  imageUrl: string | null;
  tmdb: { knownFor: string[]; biography: string | null } | null;
  seenElsewhereInLibrary: Array<{ id: string; title: string; type: string; year: number | null }>;
}

export interface CastResponse {
  item: WatchItem;
  tmdbEnrichmentEnabled: boolean;
  cast: CastMember[];
}

class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function request<T>(path: string, opts: RequestInit = {}): Promise<T> {
  const res = await fetch(`/api${path}`, {
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    ...opts,
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new ApiError(body.error ?? `Request failed (${res.status})`, res.status);
  }
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

export const api = {
  login: (username: string, password: string) =>
    request<{ user: { id: string; name: string } }>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ username, password }),
    }),
  logout: () => request<void>("/auth/logout", { method: "POST" }),
  me: () => request<{ user: { id: string; name: string } }>("/auth/me"),
  nowWatching: () => request<{ items: WatchItem[] }>("/now-watching"),
  history: () => request<{ items: WatchItem[] }>("/history"),
  cast: (itemId: string) => request<CastResponse>(`/cast/${itemId}`),
};

export { ApiError };
