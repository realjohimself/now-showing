import { Router, Response } from "express";
import { Readable } from "stream";
import { requireAuth } from "../lib/requireAuth";
import { fetchJellyfinImage } from "../lib/jellyfin";

export const imagesRouter = Router();

async function proxyImage(path: string, token: string, res: Response): Promise<void> {
  try {
    const upstream = await fetchJellyfinImage(path, token);
    if (!upstream.ok || !upstream.body) {
      res.status(upstream.status || 502).end();
      return;
    }
    res.setHeader("Content-Type", upstream.contentType ?? "image/jpeg");
    // Jellyfin image tags change whenever the underlying image changes, so a
    // long cache lifetime is safe - the tag is part of the URL.
    res.setHeader("Cache-Control", "public, max-age=604800, immutable");
    Readable.fromWeb(upstream.body as Parameters<typeof Readable.fromWeb>[0]).pipe(res);
  } catch (err) {
    console.error("Image proxy failed:", err);
    if (!res.headersSent) res.status(502).end();
  }
}

imagesRouter.get("/image/item/:itemId", requireAuth, async (req, res) => {
  const { itemId } = req.params;
  const type = req.query.type === "Backdrop" ? "Backdrop" : "Primary";
  const tag = typeof req.query.tag === "string" ? req.query.tag : undefined;
  const qs = new URLSearchParams({ quality: "90" });
  if (tag) qs.set("tag", tag);
  await proxyImage(
    `/Items/${itemId}/Images/${type}?${qs.toString()}`,
    req.session!.jellyfinAccessToken,
    res
  );
});

imagesRouter.get("/image/person/:personId", requireAuth, async (req, res) => {
  const { personId } = req.params;
  const tag = typeof req.query.tag === "string" ? req.query.tag : undefined;
  const qs = new URLSearchParams({ quality: "90" });
  if (tag) qs.set("tag", tag);
  await proxyImage(
    `/Items/${personId}/Images/Primary?${qs.toString()}`,
    req.session!.jellyfinAccessToken,
    res
  );
});
