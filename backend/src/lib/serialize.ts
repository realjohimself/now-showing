import { itemImageUrl, JellyfinItem } from "./jellyfin";

function resolveBackdropUrl(item: JellyfinItem): string | null {
  // Prefer the item's own backdrop/fanart...
  if ((item.BackdropImageTags?.length ?? 0) > 0) {
    return itemImageUrl(item.Id, "Backdrop", item.BackdropImageTags![0]);
  }
  // ...but episodes usually don't have their own - fall back to the parent
  // series' backdrop, which is almost always populated, so the details page
  // banner isn't blank for most TV episodes.
  if (item.ParentBackdropItemId && (item.ParentBackdropImageTags?.length ?? 0) > 0) {
    return itemImageUrl(item.ParentBackdropItemId, "Backdrop", item.ParentBackdropImageTags![0]);
  }
  return null;
}

export function serializeItem(item: JellyfinItem) {
  const hasPrimary = !!item.ImageTags?.Primary;

  return {
    id: item.Id,
    type: item.Type,
    title: item.Name,
    seriesId: item.SeriesId ?? null,
    seriesName: item.SeriesName ?? null,
    seasonNumber: item.ParentIndexNumber ?? null,
    episodeNumber: item.IndexNumber ?? null,
    year: item.ProductionYear ?? null,
    overview: item.Overview ?? null,
    progressPercent: item.UserData?.PlayedPercentage ?? null,
    lastPlayedDate: item.UserData?.LastPlayedDate ?? null,
    posterUrl: hasPrimary ? itemImageUrl(item.Id, "Primary", item.ImageTags?.Primary) : null,
    backdropUrl: resolveBackdropUrl(item),
  };
}
