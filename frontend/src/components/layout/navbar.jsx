import { Link } from "react-router-dom";

import Logo from "../common/Logo";
import useAuth from "../../hooks/useAuth";

const HOME_BY_ROLE = {
  patient: "/patient/dashboard",
  doctor: "/doctor/dashboard",
  admin: "/admin/dashboard",
};

function Navbar() {
  const { user } = useAuth();

  return (
    <header className="navbar">
      <Logo />

      <nav className="navbar-links" aria-label="Navigation principale">
        <Link to="/#specialites" className="navbar-anchor">
          Spécialités
        </Link>
        <Link to="/#fonctionnement" className="navbar-anchor">
          Comment ça marche
        </Link>
        <Link to="/#medecins" className="navbar-anchor">
          Vous êtes médecin ?
        </Link>

        {user ? (
          <Link to={HOME_BY_ROLE[user.role] || "/"} className="button button-accent">
            Mon espace
          </Link>
        ) : (
          <>
            <Link to="/connexion">Connexion</Link>
            <Link to="/inscription" className="button button-accent">
              S’inscrire
            </Link>
          </>
        )}
      </nav>
    </header>
  );
}

export default Navbar;
