import { useState } from "react";
import { Link } from "react-router-dom";

import Message from "../../components/common/Message";
import AuthLayout from "../../components/layout/AuthLayout";
import api from "../../services/api";

function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState({ type: "", text: "" });
  const [isLoading, setIsLoading] = useState(false);
  const [isSent, setIsSent] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();

    setMessage({ type: "", text: "" });
    setIsLoading(true);

    try {
      const response = await api.post("/auth/forgot-password", { email });

      // Message volontairement identique côté serveur que le compte
      // existe ou non : on l'affiche tel quel.
      setMessage({ type: "success", text: response.data.message });
      setIsSent(true);
    } catch (error) {
      setMessage({
        type: "error",
        text:
          error.response?.data?.message ||
          "Une erreur est survenue. Veuillez réessayer.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Un oubli, ça arrive."
      intro="Indiquez votre adresse e-mail : si un compte y est associé, vous recevrez un lien pour choisir un nouveau mot de passe, valable une heure."
      formTitle="Réinitialiser mon mot de passe"
    >
      <Message type={message.type}>{message.text}</Message>

      {!isSent && (
        <form className="form" onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="email">Adresse e-mail</label>

            <input
              id="email"
              name="email"
              type="email"
              placeholder="exemple@email.fr"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              autoComplete="email"
              required
            />
          </div>

          <button
            type="submit"
            className="button button-primary"
            disabled={isLoading}
          >
            {isLoading ? "Envoi en cours..." : "Envoyer le lien"}
          </button>
        </form>
      )}

      <p className="auth-switch">
        <Link to="/connexion">Retour à la connexion</Link>
      </p>
    </AuthLayout>
  );
}

export default ForgotPassword;
