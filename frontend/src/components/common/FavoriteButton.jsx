import { HeartIcon } from "@phosphor-icons/react";

function FavoriteButton({ isFavorite, doctorName, onToggle }) {
  return (
    <button
      type="button"
      className={`icon-button favorite-button${isFavorite ? " active" : ""}`}
      onClick={onToggle}
      aria-pressed={isFavorite}
      aria-label={`${doctorName} dans mes favoris`}
      title={isFavorite ? "Retirer des favoris" : "Ajouter aux favoris"}
    >
      <HeartIcon size={22} weight={isFavorite ? "fill" : "regular"} aria-hidden="true" />
    </button>
  );
}

export default FavoriteButton;
