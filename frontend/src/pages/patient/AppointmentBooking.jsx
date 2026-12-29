import { useEffect, useMemo, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { CalendarCheckIcon, CaretLeftIcon, CaretRightIcon } from "@phosphor-icons/react";

import DashboardLayout from "../../components/layout/DashboardLayout";
import Avatar from "../../components/common/Avatar";
import EmptyState from "../../components/common/EmptyState";
import FavoriteButton from "../../components/common/FavoriteButton";
import Loading from "../../components/common/Loading";
import Message from "../../components/common/Message";
import Rating from "../../components/common/Rating";
import useFavorites from "../../hooks/useFavorites";
import api from "../../services/api";
import {
  formatAddress,
  formatDate,
  formatLongDate,
  formatPrice,
  formatTime,
  getDateParts,
  toIsoDate,
} from "../../utils/format";

const REASON_LABELS = {
  consultation: "Consultation générale",
  "follow-up": "Consultation de suivi",
  certificate: "Certificat médical",
  urgent: "Douleur ou urgence relative",
};

const LAST_WEEK_INDEX = 7; // réservation possible jusqu'à 8 semaines à l'avance

function AppointmentBooking() {
  const { doctorId } = useParams();
  const [searchParams] = useSearchParams();
  // Présent uniquement quand on arrive depuis "Déplacer" : même parcours,
  // mais on modifie un rendez-vous existant au lieu d'en créer un.
  const rescheduleId = searchParams.get("replanifier");

  const [weekIndex, setWeekIndex] = useState(0);
  const dates = useMemo(
    () =>
      Array.from({ length: 7 }, (_, index) => {
        const date = new Date();
        date.setDate(date.getDate() + weekIndex * 7 + index);
        return toIsoDate(date);
      }),
    [weekIndex],
  );

  const [doctor, setDoctor] = useState(null);
  const [isLoadingDoctor, setIsLoadingDoctor] = useState(true);
  const [reviews, setReviews] = useState([]);

  const [selectedDate, setSelectedDate] = useState(dates[0]);
  const [slots, setSlots] = useState([]);
  const [isLoadingSlots, setIsLoadingSlots] = useState(true);
  const [slotsError, setSlotsError] = useState("");
  const [selectedTime, setSelectedTime] = useState(null);

  const [reasonType, setReasonType] = useState("consultation");
  const [note, setNote] = useState("");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [isBooked, setIsBooked] = useState(false);

  const { isFavorite, toggle: toggleFavorite, error: favoritesError } = useFavorites();

  useEffect(() => {
    api
      .get(`/doctors/${doctorId}`)
      .then((response) => setDoctor(response.data.doctor))
      .catch(() => setDoctor(null))
      .finally(() => setIsLoadingDoctor(false));

    api
      .get(`/doctors/${doctorId}/reviews`)
      .then((response) => setReviews(response.data.reviews))
      .catch(() => setReviews([]));
  }, [doctorId]);

  useEffect(() => {
    let isCurrent = true;

    const loadSlots = async () => {
      setIsLoadingSlots(true);
      setSelectedTime(null);
      setSlotsError("");

      try {
        const response = await api.get(`/doctors/${doctorId}/availability`, {
          params: { date: selectedDate },
        });
        if (isCurrent) setSlots(response.data.slots);
      } catch {
        if (!isCurrent) return;
        setSlots([]);
        setSlotsError("Impossible de charger les créneaux. Choisissez un autre jour ou réessayez.");
      } finally {
        if (isCurrent) setIsLoadingSlots(false);
      }
    };

    loadSlots();

    // En cliquant vite d'un jour à l'autre, seule la dernière réponse compte.
    return () => {
      isCurrent = false;
    };
  }, [doctorId, selectedDate]);

  const changeWeek = (offset) => {
    const nextIndex = weekIndex + offset;
    const firstDay = new Date();
    firstDay.setDate(firstDay.getDate() + nextIndex * 7);

    setWeekIndex(nextIndex);
    setSelectedDate(toIsoDate(firstDay));
  };

  const handleConfirm = async () => {
    setSubmitError("");
    setIsSubmitting(true);

    const booking = {
      scheduledOn: selectedDate,
      startTime: selectedTime,
      reason: [REASON_LABELS[reasonType], note.trim()].filter(Boolean).join(" - "),
    };

    try {
      if (rescheduleId) {
        await api.patch(`/appointments/${rescheduleId}/reschedule`, booking);
      } else {
        await api.post("/appointments", { doctorId: Number(doctorId), ...booking });
      }

      setIsBooked(true);
    } catch (error) {
      setSubmitError(
        error.response?.data?.message || "La réservation a échoué. Veuillez réessayer.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const pageTitle = rescheduleId ? "Déplacer mon rendez-vous" : "Prendre rendez-vous";

  if (isLoadingDoctor) {
    return (
      <DashboardLayout title={pageTitle}>
        <Loading />
      </DashboardLayout>
    );
  }

  if (!doctor) {
    return (
      <DashboardLayout title={pageTitle}>
        <Message>Ce médecin est introuvable ou n’est plus disponible.</Message>
        <Link to="/patient/medecins" className="button button-secondary">
          Chercher un autre médecin
        </Link>
      </DashboardLayout>
    );
  }

  if (isBooked) {
    return (
      <DashboardLayout title={rescheduleId ? "Rendez-vous déplacé" : "Demande envoyée"}>
        <section className="panel" role="status">
          <EmptyState
            icon={CalendarCheckIcon}
            title={`${formatLongDate(selectedDate)} à ${formatTime(selectedTime)}, avec ${doctor.full_name}`}
            action={
              <Link to="/patient/rendez-vous" className="button button-primary">
                Voir mes rendez-vous
              </Link>
            }
          >
            Le créneau vous est réservé. Vous recevrez une notification dès que le médecin
            l’aura confirmé.
          </EmptyState>
        </section>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout title={pageTitle}>
      <Message>{favoritesError}</Message>

      <div className="split-layout">
        <section className="panel">
          <div className="booking-doctor">
            <div className="person">
              <Avatar
                avatarUrl={doctor.avatar_url}
                firstname={doctor.firstname}
                lastname={doctor.lastname}
                size="large"
              />
              <div>
                <h2>{doctor.full_name}</h2>
                <span>{doctor.specialty || "Spécialité non renseignée"}</span>
                {doctor.average_rating && (
                  <span className="rating-summary">
                    <Rating value={Number(doctor.average_rating)} />
                    {Number(doctor.average_rating).toLocaleString("fr-FR")}
                  </span>
                )}
              </div>
            </div>

            <FavoriteButton
              isFavorite={isFavorite(doctor.doctor_id)}
              doctorName={doctor.full_name}
              onToggle={() => toggleFavorite(doctor, isFavorite(doctor.doctor_id))}
            />
          </div>

          {doctor.biography && <p className="booking-biography">{doctor.biography}</p>}

          <div className="booking-section">
            <div className="booking-section-heading">
              <h3>Quel jour ?</h3>
              <div>
                <button
                  type="button"
                  className="icon-button"
                  onClick={() => changeWeek(-1)}
                  disabled={weekIndex === 0}
                  aria-label="Semaine précédente"
                >
                  <CaretLeftIcon size={20} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="icon-button"
                  onClick={() => changeWeek(1)}
                  disabled={weekIndex === LAST_WEEK_INDEX}
                  aria-label="Semaine suivante"
                >
                  <CaretRightIcon size={20} aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="date-options">
              {dates.map((date) => {
                const { weekday, day, month } = getDateParts(date);

                return (
                  <button
                    type="button"
                    key={date}
                    aria-pressed={selectedDate === date}
                    aria-label={formatLongDate(date)}
                    onClick={() => setSelectedDate(date)}
                  >
                    <span>{weekday}</span>
                    <strong>{day}</strong>
                    <span>{month}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="booking-section">
            <h3>À quelle heure ?</h3>

            <Message>{slotsError}</Message>

            {isLoadingSlots ? (
              <p role="status">Chargement des créneaux…</p>
            ) : slots.length === 0 ? (
              !slotsError && <p role="status">Aucun créneau libre ce jour-là. Essayez un autre jour.</p>
            ) : (
              <div className="time-options">
                {slots.map((time) => (
                  <button
                    type="button"
                    key={time}
                    aria-pressed={selectedTime === time}
                    onClick={() => setSelectedTime(time)}
                  >
                    {formatTime(time)}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="booking-section form">
            <h3>Pour quelle raison ?</h3>

            <div className="form-group">
              <label htmlFor="booking-reason-type">Type de consultation</label>
              <select
                id="booking-reason-type"
                value={reasonType}
                onChange={(event) => setReasonType(event.target.value)}
              >
                {Object.entries(REASON_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="booking-note">Précisions pour le médecin (facultatif)</label>
              {/* La colonne motif fait 255 caractères, type de consultation compris. */}
              <textarea
                id="booking-note"
                rows="3"
                maxLength={200}
                value={note}
                onChange={(event) => setNote(event.target.value)}
              />
            </div>
          </div>

          {reviews.length > 0 && (
            <div className="booking-section">
              <h3>Avis des patients</h3>

              <ul className="review-list">
                {reviews.map((review) => (
                  <li key={review.id}>
                    <div>
                      <strong>
                        {review.firstname} {review.lastname[0]}.
                      </strong>
                      <Rating value={review.rating} />
                    </div>
                    {review.comment && <p>{review.comment}</p>}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>

        <aside className="panel booking-summary">
          <h2>Récapitulatif</h2>

          <dl className="definition-list">
            <div>
              <dt>Médecin</dt>
              <dd>{doctor.full_name}</dd>
            </div>
            <div>
              <dt>Date</dt>
              <dd>{formatDate(selectedDate)}</dd>
            </div>
            <div>
              <dt>Heure</dt>
              <dd>{selectedTime ? formatTime(selectedTime) : "À choisir"}</dd>
            </div>
            <div>
              <dt>Adresse</dt>
              <dd>{formatAddress(doctor) || "Non renseignée"}</dd>
            </div>
            <div>
              <dt>Tarif</dt>
              <dd>{formatPrice(doctor.consultation_price) || "Non renseigné"}</dd>
            </div>
          </dl>

          <Message>{submitError}</Message>

          <button
            type="button"
            className="button button-primary"
            onClick={handleConfirm}
            disabled={!selectedTime || isSubmitting}
          >
            {isSubmitting
              ? "Envoi…"
              : rescheduleId
                ? "Déplacer le rendez-vous"
                : "Confirmer le rendez-vous"}
          </button>

          <p className="form-hint">Aucun paiement n’est demandé lors de la réservation.</p>
        </aside>
      </div>
    </DashboardLayout>
  );
}

export default AppointmentBooking;
