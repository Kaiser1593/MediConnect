// src/components/common/Avatar.jsx
// Affiche la photo de profil si elle existe, sinon les initiales.

import { resolveUploadUrl } from "../../services/api";

const TONE_COUNT = 4;

function Avatar({ avatarUrl, firstname = "", lastname = "", size = "small" }) {
  const name = `${firstname}${lastname}`;

  if (avatarUrl) {
    // alt vide : le nom est toujours écrit juste à côté.
    return <img className={`avatar avatar-${size}`} src={resolveUploadUrl(avatarUrl)} alt="" />;
  }

  // Teinte dérivée du nom : une même personne garde la même partout.
  const tone =
    Array.from(name).reduce((sum, letter) => sum + letter.charCodeAt(0), 0) % TONE_COUNT;

  return (
    <div className={`avatar avatar-${size} avatar-tone-${tone}`} aria-hidden="true">
      {`${firstname[0] || ""}${lastname[0] || ""}`.toUpperCase()}
    </div>
  );
}

export default Avatar;
