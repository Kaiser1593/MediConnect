import { useEffect, useState } from "react";
import { FileTextIcon } from "@phosphor-icons/react";

import DashboardLayout from "../../components/layout/DashboardLayout";
import DocumentRow from "../../components/common/DocumentRow";
import EmptyState from "../../components/common/EmptyState";
import Loading from "../../components/common/Loading";
import Message from "../../components/common/Message";
import api from "../../services/api";
import { DOCUMENT_CATEGORIES } from "../../utils/appointments";

function MyDocuments() {
  const [documents, setDocuments] = useState([]);
  const [category, setCategory] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .get("/documents")
      .then((response) => setDocuments(response.data.documents))
      .catch(() => setError("Impossible de charger vos documents."))
      .finally(() => setIsLoading(false));
  }, []);

  // Seules les catégories réellement présentes sont proposées.
  const categories = Object.keys(DOCUMENT_CATEGORIES).filter((key) =>
    documents.some((document) => document.category === key),
  );
  const visibleDocuments = category
    ? documents.filter((document) => document.category === category)
    : documents;

  return (
    <DashboardLayout
      title="Mes documents"
      subtitle="Ordonnances et comptes rendus remis par vos médecins. Vous seul et le médecin concerné y avez accès."
    >
      <Message>{error}</Message>

      {isLoading ? (
        <Loading />
      ) : documents.length === 0 ? (
        !error && (
          <section className="panel">
            <EmptyState icon={FileTextIcon} title="Aucun document pour l’instant">
              Quand un médecin vous transmettra un document après une consultation, vous le
              retrouverez ici.
            </EmptyState>
          </section>
        )
      ) : (
        <div className="panel-stack">
          {categories.length > 1 && (
            <div className="segmented" role="group" aria-label="Filtrer par type">
              {["", ...categories].map((key) => (
                <button
                  type="button"
                  key={key}
                  aria-pressed={category === key}
                  onClick={() => setCategory(key)}
                >
                  {key ? DOCUMENT_CATEGORIES[key] : "Tous"}
                </button>
              ))}
            </div>
          )}

          <section className="panel">
            <ul className="row-list">
              {visibleDocuments.map((document) => (
                <li key={document.id}>
                  <DocumentRow document={document} onError={setError} />
                </li>
              ))}
            </ul>
          </section>
        </div>
      )}
    </DashboardLayout>
  );
}

export default MyDocuments;
