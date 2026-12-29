// src/context/ConfirmContext.js
// Valeur par défaut : la fenêtre native, si ConfirmProvider est absent
// (test d'un composant isolé, par exemple).

import { createContext } from "react";

const ConfirmContext = createContext(async ({ title, message }) =>
  window.confirm([title, message].filter(Boolean).join("\n")),
);

export default ConfirmContext;
