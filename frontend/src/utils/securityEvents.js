// src/utils/securityEvents.js

export const EVENT_LABELS = {
  LOGIN_SUCCESS: "Connexion réussie",
  LOGIN_FAILED: "Connexion échouée",
  REGISTER: "Inscription",
  PASSWORD_CHANGED: "Mot de passe modifié",
  PASSWORD_RESET_REQUESTED: "Réinitialisation demandée",
  PASSWORD_RESET: "Mot de passe réinitialisé",
  ACCESS_DENIED: "Accès refusé",
  DOCTOR_APPROVED: "Médecin validé",
  DOCTOR_REVOKED: "Validation médecin révoquée",
  USER_STATUS_CHANGED: "Statut modifié",
  ACCOUNT_ANONYMIZED: "Compte supprimé",
};

// Classe de StatusBadge : réussite, à surveiller ou refus.
export const EVENT_TONES = {
  LOGIN_SUCCESS: "confirmed",
  LOGIN_FAILED: "cancelled",
  REGISTER: "confirmed",
  ACCESS_DENIED: "cancelled",
  DOCTOR_APPROVED: "confirmed",
  DOCTOR_REVOKED: "cancelled",
  ACCOUNT_ANONYMIZED: "cancelled",
};
