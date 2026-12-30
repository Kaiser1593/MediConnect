// src/utils/appointmentEvents.js
// L'assistant peut réserver ou annuler par-dessus n'importe quelle page :
// cet événement prévient celles qui affichent des rendez-vous.

import { useEffect, useState } from "react";

const EVENT_NAME = "mediconnect:appointments-changed";

export const announceAppointmentsChanged = () => window.dispatchEvent(new Event(EVENT_NAME));

// Change à chaque annonce : à placer dans les dépendances du chargement.
export const useAppointmentsVersion = () => {
  const [version, setVersion] = useState(0);

  useEffect(() => {
    const handleChange = () => setVersion((previous) => previous + 1);
    window.addEventListener(EVENT_NAME, handleChange);
    return () => window.removeEventListener(EVENT_NAME, handleChange);
  }, []);

  return version;
};
