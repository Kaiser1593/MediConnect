import { StarIcon } from "@phosphor-icons/react";

const VALUES = [1, 2, 3, 4, 5];

// Note en lecture seule, arrondie à l'étoile la plus proche ; la valeur
// exacte reste donnée en toutes lettres aux lecteurs d'écran.
function Rating({ value }) {
  return (
    <span className="rating" role="img" aria-label={`${value} sur 5`}>
      {VALUES.map((star) => (
        <StarIcon key={star} size={16} weight={star <= Math.round(value) ? "fill" : "regular"} />
      ))}
    </span>
  );
}

export function RatingInput({ value, onChange }) {
  return (
    <fieldset className="rating-input">
      <legend>Votre note</legend>
      {VALUES.map((star) => (
        <button
          type="button"
          key={star}
          onClick={() => onChange(star)}
          aria-label={`${star} étoile${star > 1 ? "s" : ""}`}
          aria-pressed={star === value}
        >
          <StarIcon size={28} weight={star <= value ? "fill" : "regular"} aria-hidden="true" />
        </button>
      ))}
    </fieldset>
  );
}

export default Rating;
