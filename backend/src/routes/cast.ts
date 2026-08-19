import { Router } from "express";
import { requireAuth } from "../lib/requireAuth";
import {
  getItem,
  findOtherLibraryCredits,
  personImageUrl,
  JellyfinPerson,
} from "../lib/jellyfin";
import { serializeItem } from "../lib/serialize";
import { enrichPerson } from "../lib/tmdb";
import { tmdbEnabled } from "../lib/config";

export const castRouter = Router();

function isGuestStar(person: JellyfinPerson): boolean {
  const type = (person.Type ?? "").toLowerCase();
  const role = (person.Role ?? "").toLowerCase();
  return type.includes("guest") || role.includes("guest star");
}

// Actor-like credits worth showing; skip crew (directors, writers, etc.) by default.
function isCastCredit(person: JellyfinPerson): boolean {
  const type = (person.Type ?? "").toLowerCase();
  return type === "actor" || type.includes("guest");
}

castRouter.get("/cast/:itemId", requireAuth, async (req, res) => {
  const { itemId } = req.params;
  const { jellyfinUserId, jellyfinAccessToken } = req.session!;

  try {
    const item = await getItem(jellyfinUserId, jellyfinAccessToken, itemId);
    const people = (item.People ?? []).filter(isCastCredit);

    // Guest stars first, then regular cast, each in the order Jellyfin returned them.
    const ordered = [...people].sort((a, b) => {
      const ga = isGuestStar(a) ? 0 : 1;
      const gb = isGuestStar(b) ? 0 : 1;
      return ga - gb;
    });

    const cast = await Promise.all(
      ordered.map(async (person) => {
        const [tmdb, otherCredits] = await Promise.all([
          enrichPerson(person.Name),
          findOtherLibraryCredits(
            jellyfinUserId,
            jellyfinAccessToken,
            person.Id,
            item.SeriesId ?? item.Id
          ).catch(() => []),
        ]);

        return {
          id: person.Id,
          name: person.Name,
          role: person.Role ?? null,
          isGuestStar: isGuestStar(person),
          imageUrl: person.PrimaryImageTag
            ? personImageUrl(person.Id, person.PrimaryImageTag)
            : tmdb?.profileImageUrl ?? null,
          tmdb: tmdb
            ? {
                knownFor: tmdb.knownFor,
                biography: tmdb.biography,
              }
            : null,
          seenElsewhereInLibrary: otherCredits.map((c) => ({
            id: c.Id,
            title: c.Name,
            type: c.Type,
            year: c.ProductionYear ?? null,
          })),
        };
      })
    );

    res.json({
      item: serializeItem(item),
      tmdbEnrichmentEnabled: tmdbEnabled,
      cast,
    });
  } catch (err) {
    console.error("Failed to fetch cast:", err);
    res.status(502).json({ error: "Could not fetch cast information from Jellyfin." });
  }
});
