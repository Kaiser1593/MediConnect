import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { BriefcaseIcon, HeartIcon, MagnifyingGlassIcon, MapPinIcon } from "@phosphor-icons/react";

import DashboardLayout from "../../components/layout/DashboardLayout";
import Avatar from "../../components/common/Avatar";
import EmptyState from "../../components/common/EmptyState";
import FavoriteButton from "../../components/common/FavoriteButton";
import Loading from "../../components/common/Loading";
import Message from "../../components/common/Message";
import Pagination from "../../components/common/Pagination";
import Rating from "../../components/common/Rating";
import useFavorites from "../../hooks/useFavorites";
import api from "../../services/api";
import { formatPrice, plural } from "../../utils/format";

function DoctorCard({ doctor, isFavorite, onToggleFavorite }) {
  return (
    <article className="panel doctor-card">
      <div className="person">
        <Avatar
          avatarUrl={doctor.avatar_url}
          firstname={doctor.firstname}
          lastname={doctor.lastname}
          size="large"
        />
        <div>
          <h3>{doctor.full_name}</h3>
          <span>{doctor.specialty || "Spécialité non renseignée"}</span>
          {doctor.average_rating ? (
            <span className="rating-summary">
              <Rating value={Number(doctor.average_rating)} />
              {Number(doctor.average_rating).toLocaleString("fr-FR")} ({doctor.review_count} avis)
            </span>
          ) : (
            <span>Pas encore d’avis</span>
          )}
        </div>
      </div>

      <ul className="doctor-facts">
        <li>
          <MapPinIcon size={19} aria-hidden="true" />
          {doctor.city || "Ville non renseignée"}
        </li>
        {doctor.experience_years > 0 && (
          <li>
            <BriefcaseIcon size={19} aria-hidden="true" />
            {plural(doctor.experience_years, "an")} d’expérience
          </li>
        )}
        {doctor.consultation_price && (
          <li>
            <strong>{formatPrice(doctor.consultation_price)}</strong> la consultation
          </li>
        )}
      </ul>

      <FavoriteButton
        isFavorite={isFavorite}
        doctorName={doctor.full_name}
        onToggle={() => onToggleFavorite(doctor, isFavorite)}
      />

      <Link to={`/patient/reservation/${doctor.doctor_id}`} className="button button-primary">
        Prendre rendez-vous
      </Link>
    </article>
  );
}

function DoctorSearch() {
  // Les filtres vivent dans l'URL : une recherche se partage, survit à un
  // rechargement, et l'accueil peut y mener directement.
  const [searchParams, setSearchParams] = useSearchParams();
  const search = searchParams.get("search") || "";
  const specialty = searchParams.get("specialty") || "";
  const city = searchParams.get("city") || "";
  const page = Number(searchParams.get("page")) || 1;
  const showFavorites = searchParams.has("favoris");

  const [specialties, setSpecialties] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, totalPages: 1 });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const favorites = useFavorites();

  useEffect(() => {
    api
      .get("/specialties")
      .then((response) => setSpecialties(response.data.specialties))
      .catch(() => {
        // Un échec ici n'empêche pas la recherche : le filtre reste vide.
      });
  }, []);

  useEffect(() => {
    let isCurrent = true;

    const loadDoctors = async () => {
      setIsLoading(true);
      setError("");

      try {
        const response = await api.get("/doctors", {
          params: {
            search: search || undefined,
            specialty: specialty || undefined,
            city: city || undefined,
            page,
          },
        });

        if (!isCurrent) return;
        setDoctors(response.data.doctors);
        setPagination(response.data.pagination);
      } catch {
        if (isCurrent) setError("Impossible de charger la liste des médecins.");
      } finally {
        if (isCurrent) setIsLoading(false);
      }
    };

    loadDoctors();

    // Une réponse tardive ne doit pas écraser une recherche plus récente.
    return () => {
      isCurrent = false;
    };
  }, [search, specialty, city, page]);

  const handleSubmit = (event) => {
    event.preventDefault();
    const filters = Object.fromEntries(new FormData(event.target));
    setSearchParams(Object.entries(filters).filter(([, value]) => value.trim()));
  };

  const changePage = (nextPage) => {
    const params = new URLSearchParams(searchParams);
    params.set("page", nextPage);
    setSearchParams(params);
    window.scrollTo(0, 0);
  };

  const visibleDoctors = showFavorites ? favorites.favorites : doctors;
  const isListLoading = showFavorites ? favorites.isLoading : isLoading;
  const count = showFavorites ? favorites.favorites.length : pagination.total;

  return (
    <DashboardLayout title="Trouver un médecin">
      <section className="panel">
        {/* key : remet les champs à jour si l'URL change (bouton retour) */}
        <form
          className="search-form"
          onSubmit={handleSubmit}
          role="search"
          key={`${search}|${specialty}|${city}|${specialties.length}`}
        >
          <div className="form-group">
            <label htmlFor="search-name">Nom du médecin</label>
            <input id="search-name" name="search" placeholder="Dr Martin" defaultValue={search} />
          </div>

          <div className="form-group">
            <label htmlFor="search-specialty">Spécialité</label>
            <select id="search-specialty" name="specialty" defaultValue={specialty}>
              <option value="">Toutes les spécialités</option>
              {specialties.map((item) => (
                <option key={item.id} value={item.name}>
                  {item.name}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="search-city">Ville</label>
            <input id="search-city" name="city" placeholder="Paris, Lyon…" defaultValue={city} />
          </div>

          <button type="submit" className="button button-primary">
            Rechercher
          </button>
        </form>
      </section>

      <div className="results-heading">
        <h2 role="status">
          {isListLoading
            ? "Recherche en cours…"
            : showFavorites
              ? plural(count, "médecin favori", "médecins favoris")
              : plural(count, "médecin disponible", "médecins disponibles")}
        </h2>

        <div className="segmented" role="group" aria-label="Médecins affichés">
          <button
            type="button"
            aria-pressed={!showFavorites}
            onClick={() => setSearchParams({})}
          >
            Tous
          </button>
          <button
            type="button"
            aria-pressed={showFavorites}
            onClick={() => setSearchParams({ favoris: "1" })}
          >
            Mes favoris
          </button>
        </div>
      </div>

      <Message>{error || favorites.error}</Message>

      {isListLoading ? (
        <Loading />
      ) : visibleDoctors.length > 0 ? (
        <div className="panel-stack">
          {visibleDoctors.map((doctor) => (
            <DoctorCard
              key={doctor.doctor_id}
              doctor={doctor}
              isFavorite={favorites.isFavorite(doctor.doctor_id)}
              onToggleFavorite={favorites.toggle}
            />
          ))}
        </div>
      ) : showFavorites ? (
        <section className="panel">
          <EmptyState icon={HeartIcon} title="Aucun favori pour l’instant">
            Touchez le cœur à côté d’un médecin pour le retrouver ici.
          </EmptyState>
        </section>
      ) : (
        !error && (
          <section className="panel">
            <EmptyState icon={MagnifyingGlassIcon} title="Aucun médecin ne correspond">
              Essayez une autre ville ou retirez un filtre.
            </EmptyState>
          </section>
        )
      )}

      {!showFavorites && !isLoading && (
        <Pagination page={page} totalPages={pagination.totalPages} onChange={changePage} />
      )}
    </DashboardLayout>
  );
}

export default DoctorSearch;
