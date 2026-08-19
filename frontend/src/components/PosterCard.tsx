import { Link } from "react-router-dom";
import type { WatchItem } from "../api";

function subtitle(item: WatchItem): string {
  if (item.type === "Episode") {
    const parts = [];
    if (item.seasonNumber != null && item.episodeNumber != null) {
      parts.push(
        `S${String(item.seasonNumber).padStart(2, "0")}E${String(item.episodeNumber).padStart(
          2,
          "0"
        )}`
      );
    }
    parts.push(item.title);
    return parts.join(" · ");
  }
  return item.year ? String(item.year) : "";
}

export function PosterCard({ item }: { item: WatchItem }) {
  const heading = item.type === "Episode" ? item.seriesName ?? item.title : item.title;

  return (
    <Link to={`/cast/${item.id}`} className="poster-card">
      <div className="poster-image-wrap">
        {item.posterUrl || item.backdropUrl ? (
          <img
            src={item.posterUrl ?? item.backdropUrl!}
            alt={heading}
            loading="lazy"
            className="poster-image"
          />
        ) : (
          <div className="poster-placeholder">{heading[0]}</div>
        )}
        {item.progressPercent != null && item.progressPercent > 0 && (
          <div className="poster-progress">
            <div className="poster-progress-bar" style={{ width: `${item.progressPercent}%` }} />
          </div>
        )}
      </div>
      <div className="poster-caption">
        <div className="poster-title">{heading}</div>
        <div className="poster-subtitle">{subtitle(item)}</div>
      </div>
    </Link>
  );
}
