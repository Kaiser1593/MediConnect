// src/utils/format.js
// Mise en forme partagée par toutes les pages.

export const capitalize = (text) => text.charAt(0).toUpperCase() + text.slice(1);

// "2026-08-20" ou "2026-08-20T00:00:00.000Z" (format renvoyé par l'API
// pour une date sans heure) : lu en UTC pour ne jamais glisser d'un jour.
const parseDay = (isoDate) => new Date(`${isoDate.slice(0, 10)}T00:00:00Z`);

const formatDay = (isoDate, options) =>
  parseDay(isoDate).toLocaleDateString("fr-FR", { timeZone: "UTC", ...options });

export const formatDate = (isoDate) =>
  formatDay(isoDate, { day: "numeric", month: "long", year: "numeric" });

export const formatLongDate = (isoDate) =>
  capitalize(formatDay(isoDate, { weekday: "long", day: "numeric", month: "long" }));

export const getDateParts = (isoDate) => ({
  weekday: formatDay(isoDate, { weekday: "short" }),
  day: formatDay(isoDate, { day: "numeric" }),
  month: formatDay(isoDate, { month: "short" }),
});

// Horodatage complet (date_creation...) : affiché dans le fuseau local.
export const formatTimestamp = (isoDate) =>
  new Date(isoDate).toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });

export const formatDateTime = (isoDate) =>
  new Date(isoDate).toLocaleString("fr-FR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

export const formatTime = (time) => time.slice(0, 5).replace(":", " h ");

export const formatRelativeTime = (isoDate) => {
  const minutes = Math.max(Math.round((Date.now() - new Date(isoDate).getTime()) / 60000), 0);

  if (minutes < 1) return "à l’instant";
  if (minutes < 60) return `il y a ${minutes} min`;

  const hours = Math.round(minutes / 60);
  if (hours < 24) return `il y a ${hours} h`;

  return `il y a ${Math.round(hours / 24)} j`;
};

export const formatFileSize = (bytes) =>
  bytes < 1024 * 1024
    ? `${Math.max(Math.round(bytes / 1024), 1)} Ko`
    : `${(bytes / (1024 * 1024)).toLocaleString("fr-FR", { maximumFractionDigits: 1 })} Mo`;

export const formatPrice = (price) =>
  price ? `${Number(price).toLocaleString("fr-FR")} €` : null;

export const formatAddress = ({ address, postal_code: postalCode, city }) =>
  [address, [postalCode, city].filter(Boolean).join(" ")].filter(Boolean).join(", ");

export const plural = (count, singular, pluralForm = `${singular}s`) =>
  `${count} ${count > 1 ? pluralForm : singular}`;

// Format local (pas toISOString) : une conversion en UTC peut décaler
// la date d'un jour.
export const toIsoDate = (date) => {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
};

export const daysUntil = (isoDate) =>
  Math.round((parseDay(isoDate) - parseDay(toIsoDate(new Date()))) / 86400000);

export const formatCountdown = (isoDate) => {
  const days = daysUntil(isoDate);
  if (days <= 0) return "Aujourd’hui";
  if (days === 1) return "Demain";
  return `Dans ${days} jours`;
};
