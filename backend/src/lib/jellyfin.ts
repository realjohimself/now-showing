import { config } from "./config";

export class JellyfinError extends Error {
  constructor(message: string, public status: number) {
    super(message);
    this.name = "JellyfinError";
  }
}

function authHeader(token?: string): string {
  const parts = [
    `Client="${config.appName}"`,
    `Device="Server"`,
    `DeviceId="${config.deviceId}"`,
    `Version="${config.appVersion}"`,
  ];
  if (token) parts.push(`Token="${token}"`);
  return `MediaBrowser ${parts.join(", ")}`;
}

async function jf<T>(
  path: string,
  opts: { method?: string; token?: string; body?: unknown } = {}
): Promise<T> {
  const url = `${config.jellyfinUrl}${path}`;
  const res = await fetch(url, {
    method: opts.method ?? "GET",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      "X-Emby-Authorization": authHeader(opts.token),
      ...(opts.token ? { "X-Emby-Token": opts.token } : {}),
    },
    body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new JellyfinError(
      `Jellyfin request failed: ${opts.method ?? "GET"} ${path} -> ${res.status} ${text}`,
      res.status
    );
  }

  if (res.status === 204) return undefined as T;
  const contentType = res.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) return undefined as T;
  return (await res.json()) as T;
}

export interface JellyfinAuthResult {
  User: { Id: string; Name: string };
  AccessToken: string;
  ServerId: string;
}

export async function authenticateByName(
  username: string,
  password: string
): Promise<JellyfinAuthResult> {
  return jf<JellyfinAuthResult>("/Users/AuthenticateByName", {
    method: "POST",
    body: { Username: username, Pw: password },
  });
}

export interface JellyfinPerson {
  Id: string;
  Name: string;
  Role?: string;
  Type: string; // "Actor" | "GuestStar" | "Director" | "Writer" | ...
  PrimaryImageTag?: string;
}

export interface JellyfinItem {
  Id: string;
  Name: string;
  Type: string; // "Episode" | "Movie" | "Series" | ...
  SeriesId?: string;
  SeriesName?: string;
  SeasonName?: string;
  ParentIndexNumber?: number; // season number for episodes
  IndexNumber?: number; // episode number for episodes
  ProductionYear?: number;
  Overview?: string;
  ImageTags?: Record<string, string>;
  BackdropImageTags?: string[];
  // Episodes usually don't carry their own backdrop/banner art - these point
  // at the parent series' images instead, which almost always exist.
  ParentBackdropItemId?: string;
  ParentBackdropImageTags?: string[];
  People?: JellyfinPerson[];
  UserData?: {
    PlaybackPositionTicks?: number;
    PlayedPercentage?: number;
    Played?: boolean;
    LastPlayedDate?: string;
  };
}

export async function getResumeItems(
  userId: string,
  token: string
): Promise<JellyfinItem[]> {
  const qs = new URLSearchParams({
    Limit: "6",
    MediaTypes: "Video",
    Fields: "Overview,SeriesName,ParentIndexNumber,IndexNumber,ProductionYear,ParentBackdropImageTags",
  });
  const data = await jf<{ Items: JellyfinItem[] }>(
    `/Users/${userId}/Items/Resume?${qs.toString()}`,
    { token }
  );
  return data.Items ?? [];
}

export async function getRecentlyPlayed(
  userId: string,
  token: string,
  limit = 40
): Promise<JellyfinItem[]> {
  const qs = new URLSearchParams({
    Filters: "IsPlayed",
    Recursive: "true",
    IncludeItemTypes: "Movie,Episode",
    SortBy: "DatePlayed",
    SortOrder: "Descending",
    Limit: String(limit),
    Fields: "Overview,SeriesName,ParentIndexNumber,IndexNumber,ProductionYear,ParentBackdropImageTags",
  });
  const data = await jf<{ Items: JellyfinItem[] }>(
    `/Users/${userId}/Items?${qs.toString()}`,
    { token }
  );
  return data.Items ?? [];
}

export async function getItem(
  userId: string,
  token: string,
  itemId: string
): Promise<JellyfinItem> {
  const qs = new URLSearchParams({
    Fields: "People,Overview,SeriesName,ParentIndexNumber,IndexNumber,ProductionYear,ParentBackdropImageTags",
  });
  return jf<JellyfinItem>(`/Users/${userId}/Items/${itemId}?${qs.toString()}`, {
    token,
  });
}

// These return paths on OUR OWN backend (/api/image/...), not the Jellyfin
// server directly. Jellyfin's URL is an internal LAN address the browser
// generally can't reach from outside the home network - see fetchJellyfinImage
// below, which is what actually does the image proxying.
export function personImageUrl(personId: string, tag?: string): string {
  const qs = tag ? `?tag=${encodeURIComponent(tag)}` : "";
  return `/api/image/person/${personId}${qs}`;
}

export function itemImageUrl(
  itemId: string,
  imageType: "Primary" | "Backdrop" = "Primary",
  tag?: string
): string {
  const params = new URLSearchParams({ type: imageType });
  if (tag) params.set("tag", tag);
  return `/api/image/item/${itemId}?${params.toString()}`;
}

export interface UpstreamImage {
  ok: boolean;
  status: number;
  contentType: string | null;
  body: ReadableStream<Uint8Array> | null;
}

// Fetches image bytes straight from Jellyfin server-side, so the backend can
// stream them back to the browser without exposing Jellyfin's internal URL.
export async function fetchJellyfinImage(path: string, token: string): Promise<UpstreamImage> {
  const url = `${config.jellyfinUrl}${path}`;
  const res = await fetch(url, {
    headers: {
      "X-Emby-Authorization": authHeader(token),
      "X-Emby-Token": token,
    },
  });
  return {
    ok: res.ok,
    status: res.status,
    contentType: res.headers.get("content-type"),
    body: res.body,
  };
}

export async function findOtherLibraryCredits(
  userId: string,
  token: string,
  personId: string,
  excludeItemId: string
): Promise<JellyfinItem[]> {
  const qs = new URLSearchParams({
    PersonIds: personId,
    Recursive: "true",
    IncludeItemTypes: "Movie,Series",
    Fields: "ProductionYear",
    Limit: "8",
  });
  const data = await jf<{ Items: JellyfinItem[] }>(
    `/Users/${userId}/Items?${qs.toString()}`,
    { token }
  );
  return (data.Items ?? []).filter((i) => i.Id !== excludeItemId);
}
