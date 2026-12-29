import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import DashboardLayout from "../../components/layout/DashboardLayout";
import DataTable from "../../components/common/DataTable";
import EmptyState from "../../components/common/EmptyState";
import Loading from "../../components/common/Loading";
import Message from "../../components/common/Message";
import StatusBadge from "../../components/common/StatusBadge";
import { ROLE_LABELS } from "../../config/navigation";
import api from "../../services/api";
import { formatRelativeTime, formatTimestamp } from "../../utils/format";
import { EVENT_LABELS } from "../../utils/securityEvents";

const USER_COLUMNS = [
  { label: "Utilisateur", isTitle: true, render: (item) => `${item.firstname} ${item.lastname}` },
  { label: "Adresse e-mail", render: (item) => item.email },
  { label: "Rôle", render: (item) => ROLE_LABELS[item.role] || item.role },
  { label: "Inscription", render: (item) => formatTimestamp(item.created_at) },
  {
    label: "Statut",
    render: (item) => (
      <StatusBadge status={item.is_active ? "confirmed" : "cancelled"}>
        {item.is_active ? "Actif" : "Désactivé"}
      </StatusBadge>
    ),
  },
];

function RegistrationsChart() {
  const [months, setMonths] = useState(6);
  const [series, setSeries] = useState(null);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    let isCurrent = true;

    api
      .get("/admin/stats/registrations", { params: { months } })
      .then((response) => {
        if (!isCurrent) return;
        setSeries(response.data.series);
        setHasError(false);
      })
      .catch(() => {
        if (isCurrent) setHasError(true);
      });

    return () => {
      isCurrent = false;
    };
  }, [months]);

  const max = Math.max(1, ...(series || []).map((entry) => entry.count));

  return (
    <section className="panel">
      <div className="panel-heading">
        <h2>Nouvelles inscriptions</h2>
        <select
          value={months}
          onChange={(event) => setMonths(Number(event.target.value))}
          aria-label="Période affichée"
        >
          <option value={1}>Dernier mois</option>
          <option value={3}>3 derniers mois</option>
          <option value={6}>6 derniers mois</option>
        </select>
      </div>

      {hasError ? (
        <Message>Impossible de charger les inscriptions.</Message>
      ) : !series ? (
        <Loading />
      ) : series.every((entry) => entry.count === 0) ? (
        <EmptyState title="Aucune inscription sur cette période" />
      ) : (
        <ul className="bar-chart">
          {series.map((entry, index) => (
            <li key={`${entry.label}-${index}`}>
              <strong>{entry.count}</strong>
              <div className="bar-track" aria-hidden="true">
                <div className="bar" style={{ height: `${(entry.count / max) * 100}%` }} />
              </div>
              <span>{entry.label}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function AdminDashboard() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [approvingId, setApprovingId] = useState(null);

  // Incrémenté après une validation pour relancer le chargement.
  const [reloadIndex, setReloadIndex] = useState(0);

  useEffect(() => {
    Promise.all([
      api.get("/admin/stats"),
      api.get("/admin/users", { params: { limit: 5 } }),
      api.get("/admin/doctors/pending"),
      api.get("/admin/logs", { params: { limit: 5 } }),
    ])
      .then(([stats, users, pending, logs]) =>
        setData({
          stats: stats.data.stats,
          users: users.data.users,
          pendingDoctors: pending.data.doctors,
          logs: logs.data.logs,
        }),
      )
      .catch(() => setError("Impossible de charger les données du tableau de bord."));
  }, [reloadIndex]);

  const handleApprove = async (doctorId) => {
    setApprovingId(doctorId);
    setError("");

    try {
      await api.patch(`/admin/doctors/${doctorId}/approve`);
      setReloadIndex((previous) => previous + 1);
    } catch {
      setError("La validation du médecin a échoué. Réessayez.");
    } finally {
      setApprovingId(null);
    }
  };

  const pendingColumns = [
    { label: "Médecin", isTitle: true, render: (item) => `Dr ${item.firstname} ${item.lastname}` },
    { label: "Adresse e-mail", render: (item) => item.email },
    { label: "Ville", render: (item) => item.city || "Non renseignée" },
    { label: "Inscription", render: (item) => formatTimestamp(item.created_at) },
    {
      label: "Action",
      isAction: true,
      render: (item) => (
        <button
          type="button"
          className="button button-primary button-small"
          disabled={approvingId === item.id}
          onClick={() => handleApprove(item.id)}
        >
          {approvingId === item.id ? "Validation…" : "Valider"}
        </button>
      ),
    },
  ];

  return (
    <DashboardLayout title="Vue d’ensemble">
      <Message>{error}</Message>

      {!data && !error && <Loading />}

      {data && (
        <>
          <dl className="figures">
            <div>
              <dt>utilisateurs</dt>
              <dd>{data.stats.totalUsers}</dd>
            </div>
            <div>
              <dt>médecins validés</dt>
              <dd>{data.stats.approvedDoctors}</dd>
            </div>
            <div>
              <dt>rendez-vous acceptés</dt>
              <dd>{data.stats.totalAppointments}</dd>
            </div>
          </dl>

          <section className="panel">
            <div className="panel-heading">
              <div>
                <h2>Médecins à valider</h2>
                <p>Ils n’apparaissent pas encore dans les recherches.</p>
              </div>
              <Link to="/admin/medecins" className="text-button">
                Tous les médecins
              </Link>
            </div>

            {data.pendingDoctors.length === 0 ? (
              <EmptyState title="Aucune demande en attente" />
            ) : (
              <DataTable
                caption="Médecins à valider"
                columns={pendingColumns}
                rows={data.pendingDoctors}
              />
            )}
          </section>

          <div className="split-layout">
            <RegistrationsChart />

            <section className="panel">
              <div className="panel-heading">
                <h2>Activité récente</h2>
                <Link to="/admin/journaux" className="text-button">
                  Journaux
                </Link>
              </div>

              {data.logs.length === 0 ? (
                <EmptyState title="Aucune activité récente" />
              ) : (
                <ul className="activity-list">
                  {data.logs.map((log) => (
                    <li key={log.id}>
                      <strong>{EVENT_LABELS[log.event_type] || log.event_type}</strong>
                      <span>
                        {log.firstname && `${log.firstname} ${log.lastname}, `}
                        {formatRelativeTime(log.created_at)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          <section className="panel">
            <div className="panel-heading">
              <h2>Derniers inscrits</h2>
            </div>
            <DataTable caption="Derniers inscrits" columns={USER_COLUMNS} rows={data.users} />
          </section>
        </>
      )}
    </DashboardLayout>
  );
}

export default AdminDashboard;
