import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CalendarPlusIcon, HeartIcon } from "@phosphor-icons/react";

import DashboardLayout from "../../components/layout/DashboardLayout";
import Avatar from "../../components/common/Avatar";
import DateTile from "../../components/common/DateTile";
import EmptyState from "../../components/common/EmptyState";
import Loading from "../../components/common/Loading";
import Message from "../../components/common/Message";
import StatusBadge from "../../components/common/StatusBadge";
import useAuth from "../../hooks/useAuth";
import useFavorites from "../../hooks/useFavorites";
import api from "../../services/api";
import { useAppointmentsVersion } from "../../utils/appointmentEvents";
import { downloadCalendar } from "../../utils/download";
import {
  formatAddress,
  formatCountdown,
  formatLongDate,
  formatTime,
} from "../../utils/format";

function NextVisit({ appointment, onError }) {
  if (!appointment) {
    return (
      <section className="next-visit">
        <div>
          <h2>Aucun rendez-vous prévu</h2>
          <p className="next-visit-lead">
            Cherchez un médecin par spécialité ou par ville et réservez parmi ses créneaux
            libres.
          </p>
        </div>
        <Link to="/patient/medecins" className="button button-accent">
          Trouver un médecin
        </Link>
      </section>
    );
  }

  const address = formatAddress(appointment);

  const handleCalendar = () =>
    downloadCalendar(appointment.id).catch(() =>
      onError("Le fichier d’agenda n’a pas pu être téléchargé. Réessayez."),
    );

  return (
    <section className="next-visit" aria-label="Votre prochain rendez-vous">
      <div>
        <p className="next-visit-countdown">{formatCountdown(appointment.scheduled_on)}</p>
        <h2>
          {formatLongDate(appointment.scheduled_on)} à {formatTime(appointment.start_time)}
        </h2>

        <div className="person">
          <Avatar
            avatarUrl={appointment.avatar_url}
            firstname={appointment.firstname}
            lastname={appointment.lastname}
            size="large"
          />
          <div>
            <strong>{appointment.doctor_name}</strong>
            <span>{appointment.specialty || "Spécialité non renseignée"}</span>
            {address && <span>{address}</span>}
          </div>
        </div>

        {appointment.status === "pending" && (
          <p className="next-visit-lead">
            Le médecin n’a pas encore confirmé. Vous recevrez une notification dès sa réponse.
          </p>
        )}
      </div>

      <div className="next-visit-actions">
        <button type="button" className="button button-accent" onClick={handleCalendar}>
          <CalendarPlusIcon size={20} aria-hidden="true" />
          Ajouter à mon agenda
        </button>
        <Link
          to={`/patient/reservation/${appointment.doctor_id}?replanifier=${appointment.id}`}
          className="button button-on-dark"
        >
          Déplacer
        </Link>
      </div>
    </section>
  );
}

function PatientDashboard() {
  const { user } = useAuth();
  const { favorites, isLoading: isLoadingFavorites, error: favoritesError } = useFavorites();

  const [stats, setStats] = useState(null);
  const [appointments, setAppointments] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const appointmentsVersion = useAppointmentsVersion();

  useEffect(() => {
    api
      .get("/appointments/me")
      .then((response) => {
        setStats(response.data.stats);
        setAppointments(response.data.appointments);
      })
      .catch(() => setError("Impossible de charger vos rendez-vous."))
      .finally(() => setIsLoading(false));
  }, [appointmentsVersion]);

  const [nextAppointment, ...followingAppointments] = appointments;

  return (
    <DashboardLayout title={`Bonjour ${user.firstname}`}>
      <Message>{error}</Message>

      {isLoading && <Loading />}

      {stats && (
        <>
          <NextVisit appointment={nextAppointment} onError={setError} />

          <div className="split-layout">
            <section className="panel">
              <div className="panel-heading">
                <h2>Ensuite</h2>
                <Link to="/patient/rendez-vous" className="text-button">
                  Tous mes rendez-vous
                </Link>
              </div>

              {followingAppointments.length === 0 ? (
                <EmptyState title="Rien d’autre de prévu">
                  {stats.completed > 0 &&
                    `Vous avez déjà ${stats.completed} consultation${
                      stats.completed > 1 ? "s terminées" : " terminée"
                    }.`}
                </EmptyState>
              ) : (
                <ul className="row-list">
                  {followingAppointments.map((appointment) => (
                    <li className="row" key={appointment.id}>
                      <DateTile date={appointment.scheduled_on} />
                      <span className="row-time">{formatTime(appointment.start_time)}</span>
                      <div className="person">
                        <div>
                          <strong>{appointment.doctor_name}</strong>
                          <span>{appointment.specialty || "Spécialité non renseignée"}</span>
                        </div>
                      </div>
                      <StatusBadge status={appointment.status} />
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="panel">
              <div className="panel-heading">
                <h2>Mes médecins favoris</h2>
              </div>

              {isLoadingFavorites ? (
                <Loading />
              ) : favoritesError ? (
                <Message>{favoritesError}</Message>
              ) : favorites.length === 0 ? (
                <EmptyState
                  icon={HeartIcon}
                  title="Aucun favori"
                  action={
                    <Link to="/patient/medecins" className="button button-secondary">
                      Parcourir les médecins
                    </Link>
                  }
                >
                  Touchez le cœur à côté d’un médecin pour le retrouver ici.
                </EmptyState>
              ) : (
                <ul className="row-list">
                  {favorites.map((doctor) => (
                    <li className="row" key={doctor.doctor_id}>
                      <div className="person">
                        <Avatar
                          avatarUrl={doctor.avatar_url}
                          firstname={doctor.firstname}
                          lastname={doctor.lastname}
                        />
                        <div>
                          <strong>{doctor.full_name}</strong>
                          <span>{doctor.specialty || "Spécialité non renseignée"}</span>
                        </div>
                      </div>
                      <Link
                        to={`/patient/reservation/${doctor.doctor_id}`}
                        className="button button-secondary button-small"
                        aria-label={`Réserver avec ${doctor.full_name}`}
                      >
                        Réserver
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </>
      )}
    </DashboardLayout>
  );
}

export default PatientDashboard;
