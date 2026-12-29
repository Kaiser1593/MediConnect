import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  ArrowRightIcon,
  BellRingingIcon,
  CalendarPlusIcon,
  FileTextIcon,
} from "@phosphor-icons/react";

import SlotWeek from "../components/common/SlotWeek";
import api from "../services/api";

const buildSearchPath = (filters) => {
  const params = new URLSearchParams(Object.entries(filters).filter(([, value]) => value));
  return `/patient/medecins${params.size > 0 ? `?${params}` : ""}`;
};

function Home() {
  const location = useLocation();
  const navigate = useNavigate();
  const [specialties, setSpecialties] = useState([]);

  // Les liens de la navbar ramènent ici avec un hash dans l'URL, depuis
  // n'importe quelle page : cet effet fait défiler jusqu'à la section.
  useEffect(() => {
    if (!location.hash) return;
    document.querySelector(location.hash)?.scrollIntoView();
  }, [location.hash]);

  useEffect(() => {
    api
      .get("/specialties")
      .then((response) => setSpecialties(response.data.specialties))
      .catch(() => {
        // Sans l'API, la recherche par ville reste utilisable.
      });
  }, []);

  // Un visiteur non connecté passe par la connexion, puis retrouve sa
  // recherche (voir ProtectedRoute et Login).
  const handleSearch = (event) => {
    event.preventDefault();
    navigate(buildSearchPath(Object.fromEntries(new FormData(event.target))));
  };

  return (
    <>
      <section className="hero">
        <div className="hero-content">
          <h1>Trouvez un médecin, réservez votre créneau.</h1>
          <p>
            Consultez les disponibilités réelles et prenez rendez-vous à toute heure, sans
            passer par le téléphone.
          </p>

          <form className="hero-search" onSubmit={handleSearch} role="search">
            <div className="form-group">
              <label htmlFor="home-specialty">Spécialité</label>
              <select id="home-specialty" name="specialty" defaultValue="">
                <option value="">Toutes</option>
                {specialties.map((specialty) => (
                  <option key={specialty.id} value={specialty.name}>
                    {specialty.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="home-city">Ville</label>
              <input id="home-city" name="city" placeholder="Paris, Lyon…" />
            </div>

            <button type="submit" className="button button-primary">
              Rechercher
            </button>
          </form>
        </div>

        <SlotWeek />
      </section>

      {specialties.length > 0 && (
        <section id="specialites" className="public-section specialties-section">
          <h2>De quel médecin avez-vous besoin ?</h2>

          <ul className="specialty-links">
            {specialties.map((specialty) => (
              <li key={specialty.id}>
                <Link to={buildSearchPath({ specialty: specialty.name })}>
                  {specialty.name}
                  <ArrowRightIcon size={20} aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section id="fonctionnement" className="public-section steps-section">
        <h2>Un rendez-vous en trois étapes</h2>

        <ol className="steps">
          <li>
            <h3>Cherchez</h3>
            <p>Filtrez par spécialité ou par ville, comparez les tarifs et les avis des patients.</p>
          </li>
          <li>
            <h3>Choisissez</h3>
            <p>Prenez le jour et l’heure qui vous conviennent parmi les créneaux encore libres.</p>
          </li>
          <li>
            <h3>C’est noté</h3>
            <p>Le médecin confirme votre demande et vous en êtes averti dans votre espace.</p>
          </li>
        </ol>
      </section>

      <section className="public-section follow-up">
        <h2>Et on vous suit après la réservation</h2>

        <dl>
          <div>
            <BellRingingIcon size={28} aria-hidden="true" />
            <dt>Un rappel la veille</dt>
            <dd>Vous êtes prévenu avant chaque rendez-vous confirmé. Déplacez-le en deux clics si besoin.</dd>
          </div>
          <div>
            <CalendarPlusIcon size={28} aria-hidden="true" />
            <dt>Dans votre agenda</dt>
            <dd>Ajoutez le rendez-vous à Google Agenda, Apple Calendrier ou Outlook.</dd>
          </div>
          <div>
            <FileTextIcon size={28} aria-hidden="true" />
            <dt>Vos documents au même endroit</dt>
            <dd>Retrouvez les ordonnances et comptes rendus remis par vos médecins. Vous seul et le médecin concerné y avez accès.</dd>
          </div>
        </dl>
      </section>

      <section id="medecins" className="public-section doctors-section">
        <div>
          <h2>Vous êtes médecin ?</h2>
          <p>
            Déclarez vos horaires, confirmez les demandes et transmettez vos documents
            depuis un seul espace. Votre compte est vérifié avant d’apparaître aux patients.
          </p>
        </div>

        <Link to="/inscription?profil=medecin" className="button">
          Créer mon compte médecin
        </Link>
      </section>
    </>
  );
}

export default Home;
