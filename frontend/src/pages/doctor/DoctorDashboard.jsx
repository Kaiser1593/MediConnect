import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CalendarBlankIcon } from "@phosphor-icons/react";

import DashboardLayout from "../../components/layout/DashboardLayout";
import Avatar from "../../components/common/Avatar";
import EmptyState from "../../components/common/EmptyState";
import Loading from "../../components/common/Loading";
import Message from "../../components/common/Message";
import StatusBadge from "../../components/common/StatusBadge";
import useAuth from "../../hooks/useAuth";
import api from "../../services/api";
import { formatLongDate, formatTime, plural, toIsoDate } from "../../utils/format";

// weekday : 1 = lundi ... 7 = dimanche, comme en base.
const WEEKDAY_LABELS = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi", "Dimanche"];

function DoctorDashboard() {
  const { user } = useAuth();
  const [dashboard, setDashboard] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [confirmingId, setConfirmingId] = useState(null);

  useEffect(() => {
    api
      .get("/appointments/me")
      .then((response) => setDashboard(response.data))
      .catch(() => setError("Impossible de charger votre tableau de bord."))
      .finally(() => setIsLoading(false));
  }, []);

  const handleConfirm = async (appointmentId) => {
    setConfirmingId(appointmentId);
    setError("");

    try {
      await api.patch(`/appointments/${appointmentId}/confirm`);
      setDashboard((previous) => ({
        ...previous,
        stats: { ...previous.stats, pending: previous.stats.pending - 1 },
        appointments: previous.appointments.map((appointment) =>
          appointment.id === appointmentId
            ? { ...appointment, status: "confirmed" }
            : appointment,
        ),
      }));
    } catch (submitError) {
      setError(
        submitError.response?.data?.message || "La confirmation a échoué. Veuillez réessayer.",
      );
    } finally {
      setConfirmingId(null);
    }
  };

  const { stats, appointments, availabilities, isApproved, hasSpecialty } = dashboard || {};

  return (
    <DashboardLayout
      title={`Bonjour Dr ${user.lastname}`}
      subtitle={formatLongDate(toIsoDate(new Date()))}
      actions={
        stats?.pending > 0 && (
          <Link to="/doctor/agenda" className="button button-accent">
            {plural(stats.pending, "demande")} à confirmer
          </Link>
        )
      }
    >
      <Message>{error}</Message>

      {isLoading && <Loading />}

      {dashboard && (
        <>
          {!isApproved && (
            <div className="form-message warning">
              <strong>Compte en attente de validation</strong>
              Un administrateur doit valider votre compte avant qu’il n’apparaisse dans les
              recherches des patients.
            </div>
          )}

          {isApproved && !hasSpecialty && (
            <div className="form-message warning">
              <strong>Spécialité non renseignée</strong>
              Sans elle, vous n’apparaissez pas quand un patient filtre par spécialité.{" "}
              <Link to="/doctor/profil">Compléter mon profil</Link>
            </div>
          )}

          <dl className="figures">
            <div>
              <dt>rendez-vous aujourd’hui</dt>
              <dd>{stats.today}</dd>
            </div>
            <div>
              <dt>consultations ce mois-ci</dt>
              <dd>{stats.completedThisMonth}</dd>
            </div>
            <div>
              <dt>patients suivis</dt>
              <dd>{stats.totalPatients}</dd>
            </div>
          </dl>

          <div className="split-layout">
            <section className="panel">
              <div className="panel-heading">
                <h2>Aujourd’hui</h2>
                <Link to="/doctor/agenda" className="text-button">
                  Tout mon agenda
                </Link>
              </div>

              {appointments.length === 0 ? (
                <EmptyState icon={CalendarBlankIcon} title="Aucun rendez-vous aujourd’hui" />
              ) : (
                <ul className="row-list">
                  {appointments.map((appointment) => (
                    <li className="row" key={appointment.id}>
                      <span className="row-time">{formatTime(appointment.start_time)}</span>

                      <div className="person">
                        <Avatar
                          avatarUrl={appointment.avatar_url}
                          firstname={appointment.firstname}
                          lastname={appointment.lastname}
                        />
                        <div>
                          <strong>
                            {appointment.firstname} {appointment.lastname}
                          </strong>
                          <span>{appointment.reason || "Motif non précisé"}</span>
                        </div>
                      </div>

                      {appointment.status === "pending" ? (
                        <button
                          type="button"
                          className="button button-primary button-small"
                          disabled={confirmingId === appointment.id}
                          onClick={() => handleConfirm(appointment.id)}
                        >
                          {confirmingId === appointment.id ? "Confirmation…" : "Confirmer"}
                        </button>
                      ) : (
                        <StatusBadge status={appointment.status} />
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="panel">
              <div className="panel-heading">
                <h2>Mes horaires</h2>
                <Link to="/doctor/disponibilites" className="text-button">
                  Modifier
                </Link>
              </div>

              <dl className="definition-list">
                {WEEKDAY_LABELS.map((label, index) => {
                  const ranges = availabilities.filter(({ weekday }) => weekday === index + 1);

                  return (
                    <div key={label}>
                      <dt>{label}</dt>
                      <dd>
                        {ranges.length === 0
                          ? "Fermé"
                          : ranges.map((range) => (
                              <div key={range.id}>
                                {formatTime(range.start_time)} à {formatTime(range.end_time)}
                              </div>
                            ))}
                      </dd>
                    </div>
                  );
                })}
              </dl>
            </section>
          </div>
        </>
      )}
    </DashboardLayout>
  );
}

export default DoctorDashboard;
