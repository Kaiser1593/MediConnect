// src/components/common/RgpdActions.jsx
// Droits RGPD accessibles depuis n'importe quel profil (patient ou
// médecin) : export des données personnelles et suppression de compte.
// Partagé plutôt que dupliqué entre PatientProfile et DoctorProfile.

import { useState } from "react";
import { useNavigate } from "react-router-dom";

import api from "../../services/api";
import Message from "./Message";
import useAuth from "../../hooks/useAuth";
import useConfirm from "../../hooks/useConfirm";
import { saveBlob } from "../../utils/download";

function RgpdActions() {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const confirm = useConfirm();
  const [isExporting, setIsExporting] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState("");

  const handleExport = async () => {
    setError("");
    setIsExporting(true);

    try {
      const response = await api.get("/auth/me/export");

      // Le fichier ne transite que par la mémoire du navigateur.
      saveBlob(
        new Blob([JSON.stringify(response.data, null, 2)], { type: "application/json" }),
        "mediconnect-donnees-personnelles.json",
      );
    } catch {
      setError("Impossible d'exporter vos données pour le moment.");
    } finally {
      setIsExporting(false);
    }
  };

  const handleDelete = async () => {
    const isConfirmed = await confirm({
      title: "Supprimer votre compte ?",
      message:
        "Vos informations personnelles seront anonymisées et vous serez déconnecté. Cette action est irréversible.",
      confirmLabel: "Supprimer mon compte",
    });
    if (!isConfirmed) return;

    setError("");
    setIsDeleting(true);

    try {
      await api.delete("/auth/me");
      logout();
      navigate("/", { replace: true });
    } catch {
      setError("Impossible de supprimer votre compte pour le moment.");
      setIsDeleting(false);
    }
  };

  return (
    <section className="panel">
      <div className="panel-heading">
        <div>
          <h2>Mes données personnelles</h2>
          <p>
        Conformément au RGPD, vous pouvez récupérer une copie de vos données
        personnelles ou demander la suppression de votre compte à tout
        moment.
      </p>
        </div>
      </div>

      <Message>{error}</Message>

      <div className="row-actions">
        <button
          type="button"
          className="button button-secondary"
          onClick={handleExport}
          disabled={isExporting}
        >
          {isExporting ? "Export en cours…" : "Télécharger mes données"}
        </button>

        <button
          type="button"
          className="button button-quiet-danger"
          onClick={handleDelete}
          disabled={isDeleting}
        >
          {isDeleting ? "Suppression en cours…" : "Supprimer mon compte"}
        </button>
      </div>
    </section>
  );
}

export default RgpdActions;
