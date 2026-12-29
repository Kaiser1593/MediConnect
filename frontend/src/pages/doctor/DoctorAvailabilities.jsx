import { useEffect, useState } from "react";
import { TrashIcon } from "@phosphor-icons/react";

import DashboardLayout from "../../components/layout/DashboardLayout";
import Loading from "../../components/common/Loading";
import Message from "../../components/common/Message";
import api from "../../services/api";
import { formatTime } from "../../utils/format";

// L'indice + 1 correspond au jour en base (1 = lundi ... 7 = dimanche).
const WEEKDAYS = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi", "Dimanche"];

function DoctorAvailabilities() {
  const [availabilities, setAvailabilities] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [deletingId, setDeletingId] = useState(null);
  const [formData, setFormData] = useState({
    weekday: "1",
    startTime: "09:00",
    endTime: "12:00",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Incrémenté après un ajout pour relancer le chargement.
  const [reloadIndex, setReloadIndex] = useState(0);

  useEffect(() => {
    api
      .get("/doctors/me/availabilities")
      .then((response) => setAvailabilities(response.data.availabilities))
      .catch(() => setError("Impossible de charger vos disponibilités."))
      .finally(() => setIsLoading(false));
  }, [reloadIndex]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormData((previous) => ({ ...previous, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);

    try {
      await api.post("/doctors/me/availabilities", {
        ...formData,
        weekday: Number(formData.weekday),
      });
      setReloadIndex((previous) => previous + 1);
    } catch (submitError) {
      setError(submitError.response?.data?.message || "L’ajout a échoué.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    setDeletingId(id);
    setError("");

    try {
      await api.delete(`/doctors/me/availabilities/${id}`);
      setAvailabilities((previous) => previous.filter((item) => item.id !== id));
    } catch (submitError) {
      setError(submitError.response?.data?.message || "La suppression a échoué.");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <DashboardLayout
      title="Disponibilités"
      subtitle="Ces horaires se répètent chaque semaine et génèrent les créneaux proposés aux patients."
    >
      <Message>{error}</Message>

      <section className="panel">
        <div className="panel-heading">
          <h2>Ma semaine</h2>
        </div>

        {isLoading ? (
          <Loading />
        ) : (
          <div className="availability-week">
            {WEEKDAYS.map((label, index) => {
              const ranges = availabilities.filter(({ weekday }) => weekday === index + 1);

              return (
                <div key={label}>
                  <h3>{label}</h3>
                  {ranges.length === 0 ? (
                    <p>Fermé</p>
                  ) : (
                    <ul>
                      {ranges.map((range) => {
                        const hours = `${range.start_time.slice(0, 5)} – ${range.end_time.slice(0, 5)}`;

                        return (
                          <li key={range.id}>
                            {hours}
                            <button
                              type="button"
                              className="icon-button"
                              disabled={deletingId === range.id}
                              onClick={() => handleDelete(range.id)}
                              aria-label={`Supprimer ${label.toLowerCase()}, ${formatTime(range.start_time)} à ${formatTime(range.end_time)}`}
                            >
                              <TrashIcon size={18} aria-hidden="true" />
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      <section className="panel">
        <div className="panel-heading">
          <h2>Ajouter une plage horaire</h2>
        </div>

        <form className="form" onSubmit={handleSubmit}>
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="weekday">Jour</label>
              <select id="weekday" name="weekday" value={formData.weekday} onChange={handleChange}>
                {WEEKDAYS.map((label, index) => (
                  <option key={label} value={index + 1}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="startTime">Début</label>
              <input
                id="startTime"
                name="startTime"
                type="time"
                value={formData.startTime}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="endTime">Fin</label>
              <input
                id="endTime"
                name="endTime"
                type="time"
                value={formData.endTime}
                onChange={handleChange}
                required
              />
            </div>
          </div>

          <button type="submit" className="button button-primary" disabled={isSubmitting}>
            {isSubmitting ? "Ajout…" : "Ajouter"}
          </button>
        </form>
      </section>
    </DashboardLayout>
  );
}

export default DoctorAvailabilities;
