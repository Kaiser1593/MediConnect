import { useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";

import Message from "../../components/common/Message";
import AuthLayout from "../../components/layout/AuthLayout";
import api from "../../services/api";
import useAuth from "../../hooks/useAuth";

function Register() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const from = location.state?.from;

  const [formData, setFormData] = useState({
    firstname: "",
    lastname: "",
    email: "",
    role: searchParams.get("profil") === "medecin" ? "doctor" : "patient",
    password: "",
    confirmPassword: "",
    consent: false,
  });

  const [message, setMessage] = useState({
    type: "",
    text: "",
  });

  const [isLoading, setIsLoading] = useState(false);

  const handleChange = (event) => {
    const { name, value, type, checked } = event.target;

    setFormData((previousData) => ({
      ...previousData,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    setMessage({
      type: "",
      text: "",
    });

    // Contrôle côté navigateur pour un retour immédiat.
    // Le serveur refait la même vérification : elle seule fait foi.
    if (formData.password !== formData.confirmPassword) {
      setMessage({
        type: "error",
        text: "Les mots de passe ne correspondent pas.",
      });

      return;
    }

    try {
      setIsLoading(true);

      const response = await api.post("/auth/register", formData);
      const { token, user } = response.data;

      // Le compte est créé : on connecte directement l'utilisateur
      // plutôt que de le renvoyer vers le formulaire de connexion.
      login(token, user);

      navigate(
        user.role === "doctor"
          ? "/doctor/dashboard"
          : (from && `${from.pathname}${from.search || ""}`) || "/patient/dashboard",
        { replace: true },
      );
    } catch (error) {
      const errorMessage =
        error.response?.data?.message ||
        "Une erreur est survenue lors de l'inscription.";

      setMessage({
        type: "error",
        text: errorMessage,
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Prenez soin de vous, on s’occupe du reste."
      intro="Un seul compte suffit pour réserver, déplacer ou annuler vos rendez-vous."
      formTitle="Créer un compte"
    >
      <Message type={message.type}>{message.text}</Message>

      <form className="form" onSubmit={handleSubmit}>
        <div className="form-row">
          <div className="form-group">
            <label htmlFor="firstname">Prénom</label>

            <input
              id="firstname"
              name="firstname"
              type="text"
              placeholder="Votre prénom"
              value={formData.firstname}
              onChange={handleChange}
              autoComplete="given-name"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="lastname">Nom</label>

            <input
              id="lastname"
              name="lastname"
              type="text"
              placeholder="Votre nom"
              value={formData.lastname}
              onChange={handleChange}
              autoComplete="family-name"
              required
            />
          </div>
        </div>

        <div className="form-group">
          <label htmlFor="register-email">Adresse e-mail</label>

          <input
            id="register-email"
            name="email"
            type="email"
            placeholder="exemple@email.fr"
            value={formData.email}
            onChange={handleChange}
            autoComplete="email"
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="role">Type de compte</label>

          <select
            id="role"
            name="role"
            value={formData.role}
            onChange={handleChange}
            required
          >
            <option value="patient">Patient</option>
            <option value="doctor">Médecin</option>
          </select>
        </div>

        {formData.role === "doctor" && (
          <p className="form-hint">
            Votre compte médecin devra être validé par notre équipe avant
            d’apparaître dans les résultats de recherche.
          </p>
        )}

        <div className="form-row">
          <div className="form-group">
            <label htmlFor="register-password">Mot de passe</label>

            <input
              id="register-password"
              name="password"
              type="password"
              placeholder="8 caractères minimum"
              value={formData.password}
              onChange={handleChange}
              autoComplete="new-password"
              minLength="8"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="confirm-password">
              Confirmer le mot de passe
            </label>

            <input
              id="confirm-password"
              name="confirmPassword"
              type="password"
              placeholder="Confirmez le mot de passe"
              value={formData.confirmPassword}
              onChange={handleChange}
              autoComplete="new-password"
              minLength="8"
              required
            />
          </div>
        </div>

        <label className="checkbox">
          <input
            type="checkbox"
            name="consent"
            checked={formData.consent}
            onChange={handleChange}
            required
          />

          <span>
            J’accepte les conditions d’utilisation et la politique de
            confidentialité.
          </span>
        </label>

        <button
          type="submit"
          className="button button-primary"
          disabled={isLoading}
        >
          {isLoading ? "Création en cours..." : "Créer mon compte"}
        </button>
      </form>

      <p className="auth-switch">
        Vous possédez déjà un compte ?{" "}
        <Link to="/connexion" state={location.state}>Se connecter</Link>
      </p>
    </AuthLayout>
  );
}

export default Register;
