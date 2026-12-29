import { useEffect, useState } from "react";

import DashboardLayout from "../../components/layout/DashboardLayout";
import EmptyState from "../../components/common/EmptyState";
import Loading from "../../components/common/Loading";
import Message from "../../components/common/Message";
import api from "../../services/api";
import { STATUS_LABELS } from "../../utils/appointments";

const ROLE_LABELS = {
  patient: "patients",
  doctor: "médecins",
  admin: "administrateurs",
};

function Breakdown({ title, items, emptyTitle }) {
  const total = items.reduce((sum, item) => sum + item.total, 0);

  return (
    <section className="panel">
      <div className="panel-heading">
        <h2>{title}</h2>
      </div>

      {total === 0 ? (
        <EmptyState title={emptyTitle} />
      ) : (
        <ul className="meter-list">
          {items.map((item) => (
            <li key={item.label}>
              <div>
                <span>{item.label}</span>
                <strong>
                  {item.total} ({Math.round((item.total / total) * 100)} %)
                </strong>
              </div>
              <span className="meter-track" aria-hidden="true">
                {item.total > 0 && (
                  <span
                    className="meter-fill"
                    style={{ width: `${(item.total / total) * 100}%` }}
                  />
                )}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function AdminStatistics() {
  const [statistics, setStatistics] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .get("/admin/statistics")
      .then((response) => setStatistics(response.data))
      .catch(() => setError("Impossible de charger les statistiques."));
  }, []);

  return (
    <DashboardLayout title="Statistiques" subtitle="Depuis l’ouverture de la plateforme.">
      <Message>{error}</Message>

      {!statistics && !error && <Loading />}

      {statistics && (
        <>
          <dl className="figures">
            {statistics.usersByRole.map((item) => (
              <div key={item.role}>
                <dt>{ROLE_LABELS[item.role] || item.role}</dt>
                <dd>{item.total}</dd>
              </div>
            ))}
          </dl>

          <div className="split-layout">
            <Breakdown
              title="Médecins par spécialité"
              emptyTitle="Aucun médecin inscrit"
              items={statistics.doctorsBySpecialty.map((item) => ({
                label: item.specialty,
                total: item.total,
              }))}
            />
            <Breakdown
              title="Rendez-vous par statut"
              emptyTitle="Aucun rendez-vous enregistré"
              items={statistics.appointmentsByStatus.map((item) => ({
                label: STATUS_LABELS[item.status] || item.status,
                total: item.total,
              }))}
            />
          </div>
        </>
      )}
    </DashboardLayout>
  );
}

export default AdminStatistics;
