import { useState } from "react";

import DashboardLayout from "../../components/layout/DashboardLayout";
import AdminList from "../../components/common/AdminList";
import StatusBadge from "../../components/common/StatusBadge";
import useAdminList from "../../hooks/useAdminList";
import { formatDateTime, plural } from "../../utils/format";
import { EVENT_LABELS, EVENT_TONES } from "../../utils/securityEvents";

const COLUMNS = [
  { label: "Date", render: (log) => formatDateTime(log.created_at) },
  {
    label: "Type",
    render: (log) => (
      <StatusBadge status={EVENT_TONES[log.event_type] || "pending"}>
        {EVENT_LABELS[log.event_type] || log.event_type}
      </StatusBadge>
    ),
  },
  { label: "Détail", render: (log) => log.message },
  {
    label: "Utilisateur",
    render: (log) => (log.user_id ? `${log.firstname} ${log.lastname}` : "Inconnu"),
  },
  { label: "Adresse IP", render: (log) => log.ip_address || "Inconnue" },
];

function AdminLogs() {
  const [eventType, setEventType] = useState("");
  const list = useAdminList("/admin/logs", "logs", {
    limit: 20,
    filters: eventType ? { event_type: eventType } : {},
    errorMessage: "Impossible de charger les journaux de sécurité.",
  });

  return (
    <DashboardLayout
      title="Journaux de sécurité"
      subtitle="Connexions, accès refusés et actions sensibles."
    >
      <AdminList
        list={list}
        caption="Événements de sécurité"
        summary={plural(list.total, "événement")}
        columns={COLUMNS}
        emptyTitle="Aucun événement enregistré"
        filter={
          <select
            value={eventType}
            onChange={(event) => {
              setEventType(event.target.value);
              list.setPage(1);
            }}
            aria-label="Filtrer par type d’événement"
          >
            <option value="">Tous les types</option>
            {Object.entries(EVENT_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        }
      />
    </DashboardLayout>
  );
}

export default AdminLogs;
