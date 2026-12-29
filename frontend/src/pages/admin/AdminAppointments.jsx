import { useState } from "react";

import DashboardLayout from "../../components/layout/DashboardLayout";
import AdminList from "../../components/common/AdminList";
import StatusBadge from "../../components/common/StatusBadge";
import useAdminList from "../../hooks/useAdminList";
import { STATUS_LABELS } from "../../utils/appointments";
import { formatDate, formatTime } from "../../utils/format";

const COLUMNS = [
  {
    label: "Patient",
    isTitle: true,
    render: (item) => `${item.patient_firstname} ${item.patient_lastname}`,
  },
  { label: "Médecin", render: (item) => `Dr ${item.doctor_firstname} ${item.doctor_lastname}` },
  { label: "Date", render: (item) => formatDate(item.scheduled_on) },
  { label: "Heure", render: (item) => formatTime(item.start_time) },
  { label: "Statut", render: (item) => <StatusBadge status={item.status} /> },
];

function AdminAppointments() {
  const [status, setStatus] = useState("");
  const list = useAdminList("/admin/appointments", "appointments", {
    filters: status ? { status } : {},
    errorMessage: "Impossible de charger les rendez-vous.",
  });

  return (
    <DashboardLayout title="Rendez-vous">
      <AdminList
        list={list}
        caption="Rendez-vous de la plateforme"
        summary={`${list.total} rendez-vous`}
        columns={COLUMNS}
        emptyTitle="Aucun rendez-vous ne correspond à ce filtre"
        filter={
          <select
            value={status}
            onChange={(event) => {
              setStatus(event.target.value);
              list.setPage(1);
            }}
            aria-label="Filtrer par statut"
          >
            <option value="">Tous les statuts</option>
            {Object.entries(STATUS_LABELS).map(([value, label]) => (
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

export default AdminAppointments;
