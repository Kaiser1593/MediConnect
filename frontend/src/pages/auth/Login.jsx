import { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";

import Message from "../../components/common/Message";
import AuthLayout from "../../components/layout/AuthLayout";
import api from "../../services/api";
import useAuth from "../../hooks/useAuth";

function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from;

  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });

  const [message, setMessage] = useState({ type: "", text: "" });
  const [isLoading, setIsLoading] = useState(false);

  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormData((previousData) => ({
      ...previousData,
      [name]: value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    setMessage({ type: "", text: "" });

    try {
      setIsLoading(true);

      const response = await api.post("/auth/login", formData);
      const { token, user } = response.data;

      login(token, user);

      // Si l'utilisateur avait tenté d'ouvrir une page protégée,
      // on l'y renvoie. Sinon, direction son espace selon son rôle.
      const redirectTo =
        (from && `${from.pathname}${from.search || ""}`) ||
        {
          patient: "/patient/dashboard",
          doctor: "/doctor/dashboard",
          admin: "/admin/dashboard",
        }[user.role] ||
        "/";

      navigate(redirectTo, { replace: true });
    } catch (error) {
      const errorMessage =
        error.response?.data?.message ||
        "Une erreur est survenue pendant la connexion.";

      setMessage({ type: "error", text: errorMessage });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Content de vous revoir."
      intro="Vos rendez-vous, vos médecins et vos documents vous attendent."
      formTitle="Se connecter"
    >
      <Message type={message.type}>{message.text}</Message>

      <form className="form" onSubmit={handleSubmit}>
        <div className="form-group">
          <label htmlFor="email">Adresse e-mail</label>

          <input
            id="email"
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
          <div className="password-label">
            <label htmlFor="password">Mot de passe</label>
            <Link to="/mot-de-passe-oublie">Mot de passe oublié ?</Link>
          </div>

          <input
            id="password"
            name="password"
            type="password"
            placeholder="Votre mot de passe"
            value={formData.password}
            onChange={handleChange}
            autoComplete="current-password"
            required
          />
        </div>

        <button
          type="submit"
          className="button button-primary"
          disabled={isLoading}
        >
          {isLoading ? "Connexion en cours..." : "Se connecter"}
        </button>
      </form>

      <p className="auth-switch">
        Vous n’avez pas encore de compte ?{" "}
        <Link to="/inscription" state={location.state}>Créer un compte</Link>
      </p>
    </AuthLayout>
  );
}

export default Login;
