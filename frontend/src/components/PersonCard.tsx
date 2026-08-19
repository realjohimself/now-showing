import type { CastMember } from "../api";

export function PersonCard({
  person,
  selected,
  onSelect,
}: {
  person: CastMember;
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      className={`person-card${selected ? " selected" : ""}${
        person.isGuestStar ? " guest-star" : ""
      }`}
      onClick={onSelect}
    >
      <div className="person-image-wrap">
        {person.imageUrl ? (
          <img src={person.imageUrl} alt={person.name} loading="lazy" className="person-image" />
        ) : (
          <div className="person-placeholder">{person.name[0]}</div>
        )}
        {person.isGuestStar && <span className="guest-star-badge">Guest star</span>}
      </div>
      <div className="person-name">{person.name}</div>
      {person.role && <div className="person-role">{person.role}</div>}
    </button>
  );
}
