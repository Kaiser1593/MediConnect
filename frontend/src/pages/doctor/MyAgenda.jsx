import { useEffect, useState } from "react";
import { CalendarBlankIcon, CalendarPlusIcon, FileTextIcon } from "@phosphor-icons/react";

import DashboardLayout from "../../components/layout/DashboardLayout";
import Avatar from "../../components/common/Avatar";
import DateTile from "../../components/common/DateTile";
import DocumentsModal from "../../components/common/DocumentsModal";
import EmptyState from "../../components/common/EmptyState";
import Loading from "../../components/common/Loading";
import Message from "../../components/common/Message";
import Modal from "../../components/common/Modal";
import StatusBadge from "../../components/common/StatusBadge";
import useConfirm from "../../hooks/useConfirm";
import api from "../../services/api";
import { isActive, splitAppointments } from "../../utils/appointments";
import { downloadCalendar } from "../../utils/download";
import { daysUntil, formatLongDate, formatTime, plural } from "../../utils/format";

// Une consultation ne peut être terminée qu'une fois qu'elle a eu lieu :
// comparer la date seule ne suffit pas pour un rendez-vous du jour.
const hasStarted = ({ scheduled_on: date, start_time: time }) =>
  new Date(`${date.slice(0, 10)}T${time}`) <= new Date();

function CompleteModal({ appointment, onSubmit, onClose }) {
  const [notes, setNotes] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (event) => {
    event.preventDefault();
    setIsSubmitting(true);
    setError("");

    try {
      await onSubmit(notes.trim());
    } catch (submitError) {
      setError(
        submitError.response?.data?.message || "La clôture a échoué. Veuillez réessayer.",
      );
      setIsSubmitting(false);
    }
  };

  return (
    <Modal title="Terminer la consultation" onClose={onClose}>
      <form onSubmit={handleSubmit}>
        <Message>{error}</Message>

        <div className="form-group">
          <label htmlFor="doctor-notes">
            Notes sur {appointment.firstname} {appointment.lastname} (facultatif)
          </label>
          <textarea
            id="doctor-notes"
            rows="5"
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            aria-describedby="doctor-notes-hint"
          />
          <p className="form-hint" id="doctor-notes-hint">
            Vous seul pouvez les lire. Vous pourrez ensuite transmettre une ordonnance ou un
            compte rendu au patient.
          </p>
        </div>

        <div className="modal-actions">
          <button type="button" className="button button-secondary" onClick={onClose}>
            Retour
          </button>
          <button type="submit" className="button button-primary" disabled={isSubmitting}>
            {isSubmitting ? "Enregistrement…" : "Terminer"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function AgendaRow({ appointment, isBusy, onConfirm, onComplete, onCancel, onCalendar, onDocuments }) {
  const { status } = appointment;
  const isPast = daysUntil(appointment.scheduled_on) < 0;

  return (
    <li className="row">
      <DateTile date={appointment.scheduled_on} isMuted={!isActive(appointment)} />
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

      <StatusBadge status={status} />

      <div className="row-actions">
        {status === "pending" && !isPast && (
          <button
            type="button"
            className="button button-primary button-small"
            disabled={isBusy}
            onClick={() => onConfirm(appointment)}
          >
            Confirmer
          </button>
        )}

        {status === "confirmed" && hasStarted(appointment) && (
          <button
            type="button"
            className="button button-primary button-small"
            onClick={() => onComplete(appointment)}
          >
            Terminer
          </button>
        )}

        {status === "confirmed" && !isPast && (
          <button
            type="button"
            className="button button-secondary button-small"
            onClick={() => onCalendar(appointment)}
          >
            <CalendarPlusIcon size={18} aria-hidden="true" />
            Agenda
          </button>
        )}

        {status === "completed" && (
          <button
            type="button"
            className="button button-secondary button-small"
            onClick={() => onDocuments(appointment)}
          >
            <FileTextIcon size={18} aria-hidden="true" />
            {appointment.document_count > 0
              ? plural(appointment.document_count, "document")
              : "Ajouter un document"}
          </button>
        )}

        {isActive(appointment) && (
          <button
            type="button"
            className="button button-quiet-danger button-small"
            disabled={isBusy}
            onClick={() => onCancel(appointment)}
          >
            {status === "pending" ? "Refuser" : "Annuler"}
          </button>
        )}
      </div>
    </li>
  );
}

function MyAgenda() {
  const confirm = useConfirm();
  const [appointments, setAppointments] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState(null);
  const [completing, setCompleting] = useState(null);
  const [documentsFor, setDocumentsFor] = useState(null);

  useEffect(() => {
    api
      .get("/appointments")
      .then((response) => setAppointments(response.data.appointments))
      .catch(() => setError("Impossible de charger votre agenda."))
      .finally(() => setIsLoading(false));
  }, []);

  const updateAppointment = (id, changes) =>
    setAppointments((previous) =>
      previous.map((item) => (item.id === id ? { ...item, ...changes } : item)),
    );

  const changeStatus = async ({ id }, action, status, fallbackMessage) => {
    setBusyId(id);
    setError("");

    try {
      await api.patch(`/appointments/${id}/${action}`);
      updateAppointment(id, { status });
    } catch (submitError) {
      setError(submitError.response?.data?.message || fallbackMessage);
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirm = (appointment) =>
    changeStatus(
      appointment,
      "confirm",
      "confirmed",
      "La confirmation a échoué. Veuillez réessayer.",
    );

  const handleCancel = async (appointment) => {
    const isPending = appointment.status === "pending";
    const isConfirmed = await confirm({
      title: isPending ? "Refuser cette demande ?" : "Annuler ce rendez-vous ?",
      message: `${appointment.firstname} ${appointment.lastname}, ${formatLongDate(appointment.scheduled_on).toLowerCase()} à ${formatTime(appointment.start_time)}. Le patient en sera averti.`,
      confirmLabel: isPending ? "Refuser la demande" : "Annuler le rendez-vous",
    });

    if (isConfirmed) {
      changeStatus(
        appointment,
        "cancel",
        "cancelled",
        "L’annulation a échoué. Veuillez réessayer.",
      );
    }
  };

  const handleComplete = async (doctorNotes) => {
    await api.patch(`/appointments/${completing.id}/complete`, {
      doctorNotes: doctorNotes || undefined,
    });
    updateAppointment(completing.id, { status: "completed" });
    setCompleting(null);
  };

  const handleCalendar = async ({ id }) => {
    setError("");
    try {
      await downloadCalendar(id);
    } catch {
      setError("Le fichier d’agenda n’a pas pu être téléchargé. Réessayez.");
    }
  };

  const { upcoming, past } = splitAppointments(appointments);

  const sections = [
    { title: "Demandes à confirmer", items: upcoming.filter((item) => item.status === "pending") },
    {
      title: "Rendez-vous confirmés",
      items: upcoming.filter((item) => item.status === "confirmed"),
      emptyTitle: "Aucun rendez-vous confirmé à venir",
    },
    { title: "Historique", items: past },
  ];

  return (
    <DashboardLayout title="Mon agenda">
      <Message>{error}</Message>

      {isLoading ? (
        <Loading />
      ) : (
        sections
          .filter(({ items, emptyTitle }) => items.length > 0 || emptyTitle)
          .map(({ title, items, emptyTitle }) => (
            <section className="panel" key={title}>
              <div className="panel-heading">
                <h2>{title}</h2>
              </div>

              {items.length === 0 ? (
                <EmptyState icon={CalendarBlankIcon} title={emptyTitle} />
              ) : (
                <ul className="row-list">
                  {items.map((appointment) => (
                    <AgendaRow
                      key={appointment.id}
                      appointment={appointment}
                      isBusy={busyId === appointment.id}
                      onConfirm={handleConfirm}
                      onComplete={setCompleting}
                      onCancel={handleCancel}
                      onCalendar={handleCalendar}
                      onDocuments={setDocumentsFor}
                    />
                  ))}
                </ul>
              )}
            </section>
          ))
      )}

      {completing && (
        <CompleteModal
          appointment={completing}
          onSubmit={handleComplete}
          onClose={() => setCompleting(null)}
        />
      )}

      {documentsFor && (
        <DocumentsModal
          appointment={documentsFor}
          onCountChange={(count) => updateAppointment(documentsFor.id, { document_count: count })}
          onClose={() => setDocumentsFor(null)}
        />
      )}
    </DashboardLayout>
  );
}

export default MyAgenda;
