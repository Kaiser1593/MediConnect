import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CalendarBlankIcon, CalendarPlusIcon } from "@phosphor-icons/react";

import DashboardLayout from "../../components/layout/DashboardLayout";
import Avatar from "../../components/common/Avatar";
import DateTile from "../../components/common/DateTile";
import EmptyState from "../../components/common/EmptyState";
import Loading from "../../components/common/Loading";
import Message from "../../components/common/Message";
import Rating, { RatingInput } from "../../components/common/Rating";
import StatusBadge from "../../components/common/StatusBadge";
import useConfirm from "../../hooks/useConfirm";
import api from "../../services/api";
import { useAppointmentsVersion } from "../../utils/appointmentEvents";
import { isActive, splitAppointments } from "../../utils/appointments";
import { downloadCalendar } from "../../utils/download";
import { daysUntil, formatLongDate, formatTime, plural } from "../../utils/format";

function ReviewForm({ appointmentId, onSaved, onClose }) {
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (event) => {
    event.preventDefault();
    setIsSubmitting(true);
    setError("");

    try {
      const response = await api.post("/reviews", {
        appointmentId,
        rating,
        comment: comment.trim() || undefined,
      });
      onSaved({ review_id: response.data.review.id, review_rating: rating });
    } catch (submitError) {
      setError(
        submitError.response?.data?.message || "L’envoi de l’avis a échoué. Veuillez réessayer.",
      );
      setIsSubmitting(false);
    }
  };

  return (
    <form className="form row-details" onSubmit={handleSubmit}>
      <Message>{error}</Message>

      <RatingInput value={rating} onChange={setRating} />

      <div className="form-group">
        <label htmlFor={`review-${appointmentId}`}>Votre commentaire (facultatif)</label>
        <textarea
          id={`review-${appointmentId}`}
          rows="3"
          value={comment}
          onChange={(event) => setComment(event.target.value)}
        />
      </div>

      <div className="row-actions">
        <button
          type="submit"
          className="button button-primary"
          disabled={rating === 0 || isSubmitting}
        >
          {isSubmitting ? "Envoi…" : "Publier mon avis"}
        </button>
        <button type="button" className="button button-secondary" onClick={onClose}>
          Fermer
        </button>
      </div>
    </form>
  );
}

function AppointmentRow({ appointment, onCancel, onCalendar, isCancelling, onReviewed }) {
  const [isReviewing, setIsReviewing] = useState(false);
  const canChange = isActive(appointment) && daysUntil(appointment.scheduled_on) >= 0;
  const canReview = appointment.status === "completed" && !appointment.review_id;

  return (
    <li>
      <div className="row">
        <DateTile date={appointment.scheduled_on} isMuted={!canChange} />
        <span className="row-time">{formatTime(appointment.start_time)}</span>

        <div className="person">
          <Avatar
            avatarUrl={appointment.avatar_url}
            firstname={appointment.firstname}
            lastname={appointment.lastname}
          />
          <div>
            <strong>{appointment.doctor_name}</strong>
            <span>{appointment.specialty || "Spécialité non renseignée"}</span>
          </div>
        </div>

        <StatusBadge status={appointment.status} />

        <div className="row-actions">
          {canChange && (
            <>
              <button
                type="button"
                className="button button-secondary button-small"
                onClick={() => onCalendar(appointment.id)}
              >
                <CalendarPlusIcon size={18} aria-hidden="true" />
                Agenda
              </button>
              <Link
                to={`/patient/reservation/${appointment.doctor_id}?replanifier=${appointment.id}`}
                className="button button-secondary button-small"
              >
                Déplacer
              </Link>
              <button
                type="button"
                className="button button-quiet-danger button-small"
                disabled={isCancelling}
                onClick={() => onCancel(appointment)}
              >
                {isCancelling ? "Annulation…" : "Annuler"}
              </button>
            </>
          )}

          {appointment.document_count > 0 && (
            <Link to="/patient/documents" className="button button-secondary button-small">
              {plural(appointment.document_count, "document")}
            </Link>
          )}

          {canReview && !isReviewing && (
            <button
              type="button"
              className="button button-secondary button-small"
              onClick={() => setIsReviewing(true)}
            >
              Donner mon avis
            </button>
          )}

          {appointment.review_id && <Rating value={appointment.review_rating} />}
        </div>
      </div>

      {isReviewing && canReview && (
        <ReviewForm
          appointmentId={appointment.id}
          onSaved={(review) => onReviewed(appointment.id, review)}
          onClose={() => setIsReviewing(false)}
        />
      )}
    </li>
  );
}

function MyAppointments() {
  const confirm = useConfirm();
  const [appointments, setAppointments] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [cancellingId, setCancellingId] = useState(null);
  const appointmentsVersion = useAppointmentsVersion();

  useEffect(() => {
    api
      .get("/appointments")
      .then((response) => setAppointments(response.data.appointments))
      .catch(() => setError("Impossible de charger vos rendez-vous."))
      .finally(() => setIsLoading(false));
  }, [appointmentsVersion]);

  const updateAppointment = (id, changes) =>
    setAppointments((previous) =>
      previous.map((item) => (item.id === id ? { ...item, ...changes } : item)),
    );

  const handleCancel = async (appointment) => {
    const isConfirmed = await confirm({
      title: "Annuler ce rendez-vous ?",
      message: `${formatLongDate(appointment.scheduled_on)} à ${formatTime(appointment.start_time)}, avec ${appointment.doctor_name}. Le créneau sera proposé à d’autres patients.`,
      confirmLabel: "Annuler le rendez-vous",
    });
    if (!isConfirmed) return;

    setCancellingId(appointment.id);
    setError("");

    try {
      await api.patch(`/appointments/${appointment.id}/cancel`);
      updateAppointment(appointment.id, { status: "cancelled" });
    } catch (submitError) {
      setError(
        submitError.response?.data?.message || "L’annulation a échoué. Veuillez réessayer.",
      );
    } finally {
      setCancellingId(null);
    }
  };

  const handleCalendar = async (appointmentId) => {
    setError("");
    try {
      await downloadCalendar(appointmentId);
    } catch {
      setError("Le fichier d’agenda n’a pas pu être téléchargé. Réessayez.");
    }
  };

  const { upcoming, past } = splitAppointments(appointments);

  const renderRow = (appointment) => (
    <AppointmentRow
      key={appointment.id}
      appointment={appointment}
      onCancel={handleCancel}
      onCalendar={handleCalendar}
      isCancelling={cancellingId === appointment.id}
      onReviewed={updateAppointment}
    />
  );

  return (
    <DashboardLayout
      title="Mes rendez-vous"
      actions={
        <Link to="/patient/medecins" className="button button-primary">
          Prendre rendez-vous
        </Link>
      }
    >
      <Message>{error}</Message>

      {isLoading ? (
        <Loading />
      ) : (
        <>
          <section className="panel">
            <div className="panel-heading">
              <h2>À venir</h2>
            </div>

            {upcoming.length === 0 ? (
              <EmptyState icon={CalendarBlankIcon} title="Aucun rendez-vous à venir" />
            ) : (
              <ul className="row-list">{upcoming.map(renderRow)}</ul>
            )}
          </section>

          {past.length > 0 && (
            <section className="panel">
              <div className="panel-heading">
                <h2>Historique</h2>
              </div>
              <ul className="row-list">{past.map(renderRow)}</ul>
            </section>
          )}
        </>
      )}
    </DashboardLayout>
  );
}

export default MyAppointments;
