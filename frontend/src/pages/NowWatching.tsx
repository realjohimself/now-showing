import { useEffect, useState } from "react";
import { api } from "../api";
import type { WatchItem } from "../api";
import { PosterCard } from "../components/PosterCard";

export function NowWatching() {
  const [items, setItems] = useState<WatchItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .nowWatching()
      .then((res) => setItems(res.items))
      .catch(() => setError("Could not load what you're watching right now."));
  }, []);

  if (error) return <p className="empty-state">{error}</p>;
  if (items === null) return <p className="empty-state">Loading…</p>;

  if (items.length === 0) {
    return (
      <div className="empty-state">
        <p>Nothing in progress right now.</p>
        <p className="empty-state-hint">
          Start watching something in Jellyfin and it'll show up here, along with the cast.
        </p>
      </div>
    );
  }

  return (
    <section>
      <h2 className="section-heading">Continue watching</h2>
      <div className="poster-grid">
        {items.map((item) => (
          <PosterCard key={item.id} item={item} />
        ))}
      </div>
    </section>
  );
}
