import { useEffect, useState } from "react";
import { UsersThreeIcon } from "@phosphor-icons/react";

import DashboardLayout from "../../components/layout/DashboardLayout";
import DataTable from "../../components/common/DataTable";
import EmptyState from "../../components/common/EmptyState";
import Loading from "../../components/common/Loading";
import Message from "../../components/common/Message";
import api from "../../services/api";
import { formatDate, plural } from "../../utils/format";

const COLUMNS = [
  { label: "Patient", isTitle: true, render: (item) => `${item.firstname} ${item.lastname}` },
  { label: "Adresse e-mail", render: (item) => item.email },
  { label: "Téléphone", render: (item) => item.phone || "Non renseigné" },
  { label: "Dernier rendez-vous", render: (item) => formatDate(item.last_appointment) },
  { label: "Rendez-vous", render: (item) => item.appointment_count },
];

function DoctorPatients() {
  const [patients, setPatients] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .get("/doctors/me/patients")
      .then((response) => setPatients(response.data.patients))
      .catch(() => setError("Impossible de charger la liste de vos patients."))
      .finally(() => setIsLoading(false));
  }, []);

  return (
    <DashboardLayout
      title="Mes patients"
      subtitle={patients.length > 0 ? plural(patients.length, "patient") : undefined}
    >
      <Message>{error}</Message>

      {isLoading ? (
        <Loading />
      ) : (
        !error && (
          <section className="panel">
            {patients.length === 0 ? (
              <EmptyState icon={UsersThreeIcon} title="Aucun patient pour l’instant">
                Les patients apparaissent ici dès leur première demande de rendez-vous.
              </EmptyState>
            ) : (
              <DataTable
                caption="Mes patients"
                columns={COLUMNS}
                rows={patients}
                getKey={(item) => item.patient_id}
              />
            )}
          </section>
        )
      )}
    </DashboardLayout>
  );
}

export default DoctorPatients;
