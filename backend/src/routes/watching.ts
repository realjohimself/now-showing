import { Router } from "express";
import { requireAuth } from "../lib/requireAuth";
import { getResumeItems, getRecentlyPlayed } from "../lib/jellyfin";
import { serializeItem } from "../lib/serialize";

export const watchingRouter = Router();

watchingRouter.get("/now-watching", requireAuth, async (req, res) => {
  try {
    const items = await getResumeItems(
      req.session!.jellyfinUserId,
      req.session!.jellyfinAccessToken
    );
    res.json({ items: items.map(serializeItem) });
  } catch (err) {
    console.error("Failed to fetch now-watching:", err);
    res.status(502).json({ error: "Could not fetch data from Jellyfin." });
  }
});

watchingRouter.get("/history", requireAuth, async (req, res) => {
  try {
    const items = await getRecentlyPlayed(
      req.session!.jellyfinUserId,
      req.session!.jellyfinAccessToken
    );
    res.json({ items: items.map(serializeItem) });
  } catch (err) {
    console.error("Failed to fetch history:", err);
    res.status(502).json({ error: "Could not fetch data from Jellyfin." });
  }
});
