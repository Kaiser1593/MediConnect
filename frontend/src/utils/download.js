// src/utils/download.js
// Télécharge un fichier protégé : un simple lien <a href> n'enverrait pas
// le token d'authentification, il faut donc passer par l'API.

import api from "../services/api";

export const saveBlob = (blob, filename) => {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
};

export const downloadFile = async (path, filename) => {
  const response = await api.get(path, { responseType: "blob" });
  saveBlob(response.data, filename);
};

export const downloadCalendar = (appointmentId) =>
  downloadFile(`/appointments/${appointmentId}/calendar`, "rendez-vous.ics");
