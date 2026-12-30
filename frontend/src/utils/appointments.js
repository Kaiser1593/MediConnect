// src/utils/appointments.js

import { toIsoDate } from "./format";

export const STATUS_LABELS = {
  pending: "En attente",
  confirmed: "Confirmé",
  completed: "Terminé",
  cancelled: "Annulé",
};

export const REASON_LABELS = {
  consultation: "Consultation générale",
  "follow-up": "Consultation de suivi",
  certificate: "Certificat médical",
  urgent: "Douleur ou urgence relative",
};

export const DOCUMENT_CATEGORIES = {
  prescription: "Ordonnance",
  report: "Compte rendu",
  certificate: "Certificat",
  other: "Autre document",
};

export const isActive = ({ status }) => status === "pending" || status === "confirmed";

// L'API renvoie les rendez-vous du plus récent au plus ancien : on
// inverse ceux à venir pour afficher le plus proche en premier.
export const splitAppointments = (appointments) => {
  const today = toIsoDate(new Date());
  const isUpcoming = (appointment) =>
    isActive(appointment) && appointment.scheduled_on.slice(0, 10) >= today;

  return {
    upcoming: appointments.filter(isUpcoming).reverse(),
    past: appointments.filter((appointment) => !isUpcoming(appointment)),
  };
};
