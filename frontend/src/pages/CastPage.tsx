import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../api";
import type { CastResponse } from "../api";
import { PersonCard } from "../components/PersonCard";
import { PersonDetail } from "../components/PersonDetail";

export function CastPage() {
  const { itemId } = useParams<{ itemId: string }>();
  const [data, setData] = useState<CastResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => {
    if (!itemId) return;
    setData(null);
    setError(null);
    setSelectedId(null);
    api
      .cast(itemId)
      .then((res) => {
        setData(res);
        setSelectedId(res.cast[0]?.id ?? null);
      })
      .catch(() => setError("Could not load cast information."));
  }, [itemId]);

  if (error) return <p className="empty-state">{error}</p>;
  if (!data) return <p className="empty-state">Loading…</p>;

  const { item, cast, tmdbEnrichmentEnabled } = data;
  const guestStars = cast.filter((c) => c.isGuestStar);
  const regularCast = cast.filter((c) => !c.isGuestStar);
  const selected = cast.find((c) => c.id === selectedId) ?? null;

  const heading = item.type === "Episode" ? item.seriesName ?? item.title : item.title;
  const subheading =
    item.type === "Episode" && item.seasonNumber != null && item.episodeNumber != null
      ? `S${String(item.seasonNumber).padStart(2, "0")}E${String(item.episodeNumber).padStart(
          2,
          "0"
        )} · ${item.title}`
      : item.year
      ? String(item.year)
      : "";

  return (
    <section>
      <Link to="/" className="back-link">
        ‹ Back
      </Link>

      <div
        className="cast-banner"
        style={item.backdropUrl ? { backgroundImage: `url(${item.backdropUrl})` } : undefined}
      >
        <div className="cast-banner-overlay">
          {item.posterUrl && (
            <img src={item.posterUrl} alt="" className="cast-banner-poster" />
          )}
          <div className="cast-banner-text">
            <h2>{heading}</h2>
            {subheading && <p>{subheading}</p>}
          </div>
        </div>
      </div>

      {item.overview && <p className="cast-overview">{item.overview}</p>}

      {!tmdbEnrichmentEnabled && (
        <p className="notice">
          TMDB enrichment isn't configured, so cast details are limited to what's in your Jellyfin
          library metadata.
        </p>
      )}

      {cast.length === 0 && (
        <p className="empty-state">
          No cast information found for this {item.type === "Episode" ? "episode" : "title"} yet.
          Jellyfin only shows a cast list if your metadata provider (e.g. TheMovieDB plugin) has
          scraped it - try refreshing metadata for this item in Jellyfin.
        </p>
      )}

      {guestStars.length > 0 && (
        <>
          <h3 className="section-heading">Guest starring</h3>
          <div className="person-grid">
            {guestStars.map((person) => (
              <PersonCard
                key={person.id}
                person={person}
                selected={person.id === selectedId}
                onSelect={() => setSelectedId(person.id)}
              />
            ))}
          </div>
        </>
      )}

      {regularCast.length > 0 && (
        <>
          <h3 className="section-heading">Cast</h3>
          <div className="person-grid">
            {regularCast.map((person) => (
              <PersonCard
                key={person.id}
                person={person}
                selected={person.id === selectedId}
                onSelect={() => setSelectedId(person.id)}
              />
            ))}
          </div>
        </>
      )}

      {selected && <PersonDetail person={selected} />}
    </section>
  );
}
