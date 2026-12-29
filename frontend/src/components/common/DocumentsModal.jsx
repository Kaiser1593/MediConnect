// src/components/common/DocumentsModal.jsx
// Documents d'une consultation terminée, côté médecin : dépôt, relecture
// et suppression.

import { useEffect, useState } from "react";
import { UploadSimpleIcon } from "@phosphor-icons/react";

import DocumentRow from "./DocumentRow";
import Loading from "./Loading";
import Message from "./Message";
import Modal from "./Modal";
import useConfirm from "../../hooks/useConfirm";
import api from "../../services/api";
import { DOCUMENT_CATEGORIES } from "../../utils/appointments";
import { formatFileSize } from "../../utils/format";

const MAX_FILE_SIZE = 5 * 1024 * 1024;

function DocumentsModal({ appointment, onCountChange, onClose }) {
  const confirm = useConfirm();
  const [documents, setDocuments] = useState([]);
  const [category, setCategory] = useState("prescription");
  const [file, setFile] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const url = `/documents/appointment/${appointment.id}`;

  useEffect(() => {
    api
      .get(url)
      .then((response) => setDocuments(response.data.documents))
      .catch(() => setError("Impossible de charger les documents."))
      .finally(() => setIsLoading(false));
  }, [url]);

  const updateDocuments = (nextDocuments) => {
    setDocuments(nextDocuments);
    onCountChange(nextDocuments.length);
  };

  const handleFileChange = (event) => {
    const selected = event.target.files[0];
    event.target.value = ""; // permet de resélectionner le même fichier
    if (!selected) return;

    setSuccess("");
    if (selected.size > MAX_FILE_SIZE) {
      setFile(null);
      setError("Ce fichier dépasse 5 Mo. Choisissez-en un plus léger.");
      return;
    }

    setError("");
    setFile(selected);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setSuccess("");
    setIsSending(true);

    const formData = new FormData();
    formData.append("category", category);
    formData.append("document", file);

    try {
      const response = await api.post(url, formData, {
        headers: { "Content-Type": "multipart/form-data" },
        timeout: 60000,
      });
      updateDocuments(response.data.documents);
      setFile(null);
      setSuccess("Document transmis. Le patient en est averti.");
    } catch (submitError) {
      setError(submitError.response?.data?.message || "L’envoi a échoué. Réessayez.");
    } finally {
      setIsSending(false);
    }
  };

  const handleDelete = async (document) => {
    const isConfirmed = await confirm({
      title: "Supprimer ce document ?",
      message: `« ${document.name} » ne sera plus accessible, ni pour vous ni pour le patient.`,
      confirmLabel: "Supprimer",
    });
    if (!isConfirmed) return;

    setError("");
    setSuccess("");
    try {
      await api.delete(`/documents/${document.id}`);
      updateDocuments(documents.filter((item) => item.id !== document.id));
    } catch {
      setError("La suppression a échoué. Réessayez.");
    }
  };

  return (
    <Modal title={`Documents de ${appointment.firstname} ${appointment.lastname}`} onClose={onClose}>
      <Message>{error}</Message>
      <Message type="success">{success}</Message>

      {isLoading ? (
        <Loading />
      ) : (
        documents.length > 0 && (
          <ul className="row-list">
            {documents.map((document) => (
              <li key={document.id}>
                <DocumentRow document={document} onError={setError}>
                  <button
                    type="button"
                    className="button button-quiet-danger button-small"
                    onClick={() => handleDelete(document)}
                    aria-label={`Supprimer ${document.name}`}
                  >
                    Supprimer
                  </button>
                </DocumentRow>
              </li>
            ))}
          </ul>
        )
      )}

      <form className="form booking-section" onSubmit={handleSubmit}>
        <div className="form-group">
          <label htmlFor="document-category">Type de document</label>
          <select
            id="document-category"
            value={category}
            onChange={(event) => setCategory(event.target.value)}
          >
            {Object.entries(DOCUMENT_CATEGORIES).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <input
            type="file"
            id="document-file"
            className="visually-hidden"
            accept="application/pdf,image/jpeg,image/png"
            onChange={handleFileChange}
          />
          <label htmlFor="document-file" className="button button-secondary">
            <UploadSimpleIcon size={20} aria-hidden="true" />
            {file ? "Changer de fichier" : "Choisir un fichier"}
          </label>
          <p className="form-hint document-name" role="status">
            {file ? `${file.name} (${formatFileSize(file.size)})` : "PDF, JPEG ou PNG, 5 Mo maximum."}
          </p>
        </div>

        <button type="submit" className="button button-primary" disabled={!file || isSending}>
          {isSending ? "Envoi…" : "Transmettre au patient"}
        </button>
      </form>
    </Modal>
  );
}

export default DocumentsModal;
