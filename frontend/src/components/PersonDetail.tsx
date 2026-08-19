import type { CastMember } from "../api";

export function PersonDetail({ person }: { person: CastMember }) {
  return (
    <div className="person-detail">
      <div className="person-detail-header">
        {person.imageUrl ? (
          <img src={person.imageUrl} alt={person.name} className="person-detail-image" />
        ) : (
          <div className="person-placeholder large">{person.name[0]}</div>
        )}
        <div>
          <h3>
            {person.name}
            {person.isGuestStar && <span className="guest-star-badge inline">Guest star</span>}
          </h3>
          {person.role && <p className="person-detail-role">as {person.role}</p>}
        </div>
      </div>

      {person.tmdb?.biography && (
        <p className="person-detail-bio">{truncate(person.tmdb.biography, 400)}</p>
      )}

      {person.seenElsewhereInLibrary.length > 0 && (
        <div className="person-detail-section">
          <h4>You've seen them in your library</h4>
          <ul>
            {person.seenElsewhereInLibrary.map((c) => (
              <li key={c.id}>
                {c.title}
                {c.year ? ` (${c.year})` : ""}
              </li>
            ))}
          </ul>
        </div>
      )}

      {person.tmdb && person.tmdb.knownFor.length > 0 && (
        <div className="person-detail-section">
          <h4>Known for</h4>
          <ul>
            {person.tmdb.knownFor.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
        </div>
      )}

      {!person.tmdb && person.seenElsewhereInLibrary.length === 0 && (
        <p className="person-detail-empty">No further information found for this person.</p>
      )}
    </div>
  );
}

function truncate(text: string, max: number): string {
  if (text.length <= max) return text;
  return text.slice(0, max).trimEnd() + "…";
}
