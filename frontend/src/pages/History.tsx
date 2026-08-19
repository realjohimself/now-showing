import { useEffect, useState } from "react";
import { api } from "../api";
import type { WatchItem } from "../api";
import { PosterCard } from "../components/PosterCard";

export function History() {
  const [items, setItems] = useState<WatchItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .history()
      .then((res) => setItems(res.items))
      .catch(() => setError("Could not load watch history."));
  }, []);

  if (error) return <p className="empty-state">{error}</p>;
  if (items === null) return <p className="empty-state">Loading…</p>;

  if (items.length === 0) {
    return <p className="empty-state">No watch history yet.</p>;
  }

  return (
    <section>
      <h2 className="section-heading">Watch history</h2>
      <div className="poster-grid">
        {items.map((item) => (
          <PosterCard key={item.id} item={item} />
        ))}
      </div>
    </section>
  );
}
