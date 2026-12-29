import { useState } from "react";

import DashboardLayout from "../../components/layout/DashboardLayout";
import AdminList from "../../components/common/AdminList";
import StatusBadge from "../../components/common/StatusBadge";
import useAdminList from "../../hooks/useAdminList";
import useConfirm from "../../hooks/useConfirm";
import api from "../../services/api";
import { formatTimestamp, plural } from "../../utils/format";

function AdminPatients() {
  const confirm = useConfirm();
  const [busyId, setBusyId] = useState(null);
  const list = useAdminList("/admin/users", "users", {
    filters: { role: "patient" },
    errorMessage: "Impossible de charger la liste des patients.",
  });

  const run = async (id, action, fallbackMessage) => {
    setBusyId(id);
    list.setError("");

    try {
      await action();
    } catch (error) {
      list.setError(error.response?.data?.message || fallbackMessage);
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleStatus = (patient) =>
    run(
      patient.id,
      async () => {
        await api.patch(`/admin/users/${patient.id}/status`, { is_active: !patient.is_active });
        list.updateRow(patient.id, { is_active: patient.is_active ? 0 : 1 });
      },
      "La mise à jour du statut a échoué.",
    );

  const handleDelete = async (patient) => {
    const isConfirmed = await confirm({
      title: `Supprimer ${patient.firstname} ${patient.lastname} ?`,
      message:
        "Son compte, ses rendez-vous, ses avis et ses documents seront supprimés, y compris de l’agenda des médecins. Cette action est irréversible.",
      confirmLabel: "Supprimer définitivement",
    });
    if (!isConfirmed) return;

    run(
      patient.id,
      async () => {
        await api.delete(`/admin/users/${patient.id}`);
        list.removeRow((row) => row.id === patient.id);
      },
      "La suppression a échoué.",
    );
  };

  const columns = [
    { label: "Patient", isTitle: true, render: (item) => `${item.firstname} ${item.lastname}` },
    { label: "Adresse e-mail", render: (item) => item.email },
    { label: "Inscription", render: (item) => formatTimestamp(item.created_at) },
    {
      label: "Statut",
      render: (item) => (
        <StatusBadge status={item.is_active ? "confirmed" : "cancelled"}>
          {item.is_active ? "Actif" : "Désactivé"}
        </StatusBadge>
      ),
    },
    {
      label: "Actions",
      isAction: true,
      render: (item) => (
        <div className="row-actions">
          <button
            type="button"
            className="button button-secondary button-small"
            disabled={busyId === item.id}
            onClick={() => handleToggleStatus(item)}
          >
            {item.is_active ? "Désactiver" : "Réactiver"}
          </button>
          <button
            type="button"
            className="button button-quiet-danger button-small"
            disabled={busyId === item.id}
            onClick={() => handleDelete(item)}
          >
            Supprimer
          </button>
        </div>
      ),
    },
  ];

  return (
    <DashboardLayout title="Patients">
      <AdminList
        list={list}
        caption="Patients inscrits"
        summary={plural(list.total, "patient")}
        columns={columns}
        emptyTitle="Aucun patient inscrit"
      />
    </DashboardLayout>
  );
}

export default AdminPatients;
