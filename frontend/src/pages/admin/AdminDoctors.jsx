import { useState } from "react";

import DashboardLayout from "../../components/layout/DashboardLayout";
import AdminList from "../../components/common/AdminList";
import StatusBadge from "../../components/common/StatusBadge";
import useAdminList from "../../hooks/useAdminList";
import useConfirm from "../../hooks/useConfirm";
import api from "../../services/api";
import { plural } from "../../utils/format";

function AdminDoctors() {
  const confirm = useConfirm();
  const [busyId, setBusyId] = useState(null);
  const list = useAdminList("/admin/doctors", "doctors", {
    errorMessage: "Impossible de charger la liste des médecins.",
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

  const handleApprove = (doctor) =>
    run(
      doctor.id,
      async () => {
        await api.patch(`/admin/doctors/${doctor.id}/approve`);
        list.updateRow(doctor.id, { is_approved: 1 });
      },
      "La validation a échoué.",
    );

  const handleReject = async (doctor) => {
    const isConfirmed = await confirm({
      title: `Révoquer Dr ${doctor.firstname} ${doctor.lastname} ?`,
      message: "Il disparaîtra immédiatement des résultats de recherche des patients.",
      confirmLabel: "Révoquer la validation",
    });
    if (!isConfirmed) return;

    run(
      doctor.id,
      async () => {
        await api.patch(`/admin/doctors/${doctor.id}/reject`);
        list.updateRow(doctor.id, { is_approved: 0 });
      },
      "La révocation a échoué.",
    );
  };

  const handleDelete = async (doctor) => {
    const isConfirmed = await confirm({
      title: `Supprimer Dr ${doctor.firstname} ${doctor.lastname} ?`,
      message:
        "Son compte, ses rendez-vous, ses avis et les documents remis à ses patients seront supprimés. Cette action est irréversible.",
      confirmLabel: "Supprimer définitivement",
    });
    if (!isConfirmed) return;

    run(
      doctor.id,
      async () => {
        await api.delete(`/admin/users/${doctor.user_id}`);
        list.removeRow((row) => row.id === doctor.id);
      },
      "La suppression a échoué.",
    );
  };

  const columns = [
    { label: "Médecin", isTitle: true, render: (item) => `Dr ${item.firstname} ${item.lastname}` },
    { label: "Adresse e-mail", render: (item) => item.email },
    { label: "Spécialité", render: (item) => item.specialty || "Non renseignée" },
    { label: "Ville", render: (item) => item.city || "Non renseignée" },
    {
      label: "Statut",
      render: (item) => (
        <StatusBadge status={item.is_approved ? "confirmed" : "pending"}>
          {item.is_approved ? "Validé" : "À valider"}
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
            className={`button button-small ${item.is_approved ? "button-secondary" : "button-primary"}`}
            disabled={busyId === item.id}
            onClick={() => (item.is_approved ? handleReject(item) : handleApprove(item))}
          >
            {item.is_approved ? "Révoquer" : "Valider"}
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
    <DashboardLayout title="Médecins">
      <AdminList
        list={list}
        caption="Médecins inscrits"
        summary={plural(list.total, "médecin")}
        columns={columns}
        emptyTitle="Aucun médecin inscrit"
      />
    </DashboardLayout>
  );
}

export default AdminDoctors;
