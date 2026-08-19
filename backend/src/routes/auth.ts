import { Router } from "express";
import { authenticateByName, JellyfinError } from "../lib/jellyfin";
import { createSession, destroySession, getSession } from "../lib/sessionStore";
import { config } from "../lib/config";

export const authRouter = Router();

const COOKIE_NAME = "jwc_session";

authRouter.post("/login", async (req, res) => {
  const { username, password } = req.body ?? {};
  if (typeof username !== "string" || typeof password !== "string" || !username) {
    return res.status(400).json({ error: "Username and password are required." });
  }

  try {
    const result = await authenticateByName(username, password);
    const session = createSession({
      jellyfinUserId: result.User.Id,
      jellyfinUsername: result.User.Name,
      jellyfinAccessToken: result.AccessToken,
    });

    res.cookie(COOKIE_NAME, session.id, {
      httpOnly: true,
      secure: config.isProduction,
      sameSite: "lax",
      maxAge: config.sessionTtlMs,
      path: "/",
    });

    res.json({ user: { id: result.User.Id, name: result.User.Name } });
  } catch (err) {
    if (err instanceof JellyfinError && (err.status === 401 || err.status === 400)) {
      return res.status(401).json({ error: "Incorrect username or password." });
    }
    console.error("Login failed:", err);
    res.status(502).json({ error: "Could not reach the Jellyfin server." });
  }
});

authRouter.post("/logout", (req, res) => {
  destroySession(req.cookies?.[COOKIE_NAME]);
  res.clearCookie(COOKIE_NAME, { path: "/" });
  res.status(204).end();
});

authRouter.get("/me", (req, res) => {
  const session = getSession(req.cookies?.[COOKIE_NAME]);
  if (!session) return res.status(401).json({ error: "Not logged in." });
  res.json({ user: { id: session.jellyfinUserId, name: session.jellyfinUsername } });
});

export const SESSION_COOKIE_NAME = COOKIE_NAME;
