import { randomUUID } from "crypto";
import { config } from "./config";

export interface Session {
  id: string;
  jellyfinUserId: string;
  jellyfinUsername: string;
  jellyfinAccessToken: string;
  createdAt: number;
  expiresAt: number;
}

// In-memory session store. Fine for a small homelab app with a handful of
// users - a restart just logs everyone out again. If that becomes annoying,
// swap this for a file/SQLite-backed store without touching the routes.
const sessions = new Map<string, Session>();

export function createSession(params: {
  jellyfinUserId: string;
  jellyfinUsername: string;
  jellyfinAccessToken: string;
}): Session {
  const now = Date.now();
  const session: Session = {
    id: randomUUID(),
    ...params,
    createdAt: now,
    expiresAt: now + config.sessionTtlMs,
  };
  sessions.set(session.id, session);
  return session;
}

export function getSession(id: string | undefined): Session | undefined {
  if (!id) return undefined;
  const session = sessions.get(id);
  if (!session) return undefined;
  if (session.expiresAt < Date.now()) {
    sessions.delete(id);
    return undefined;
  }
  return session;
}

export function destroySession(id: string | undefined): void {
  if (!id) return;
  sessions.delete(id);
}

// Periodically sweep expired sessions so the map doesn't grow unbounded.
setInterval(() => {
  const now = Date.now();
  for (const [id, session] of sessions) {
    if (session.expiresAt < now) sessions.delete(id);
  }
}, 60 * 60 * 1000).unref();
