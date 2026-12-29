// src/components/layout/DashboardLayout.jsx
// Layout commun aux trois espaces protégés (patient, médecin, administrateur).
// Le menu est choisi selon le rôle de l'utilisateur connecté (config/navigation.js).

import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ListIcon } from "@phosphor-icons/react";

import NotificationBell from "./NotificationBell";
import Sidebar from "./Sidebar";
import Avatar from "../common/Avatar";
import useAuth from "../../hooks/useAuth";
import { MENUS, ROLE_LABELS } from "../../config/navigation";

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])';

function DashboardLayout({ title, subtitle, actions, children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const sidebarRef = useRef(null);
  const menuToggleRef = useRef(null);

  const handleLogout = () => {
    logout();
    navigate("/connexion", { replace: true });
  };

  const closeMobileMenu = useCallback(() => {
    setIsMobileMenuOpen(false);
    // Rend la main au bouton qui a ouvert le menu : un utilisateur au
    // clavier ne se retrouve jamais avec le focus perdu au milieu de la
    // page après une fermeture (Échap, clic sur un lien, sur le fond...).
    menuToggleRef.current?.focus();
  }, []);

  // En dessous de 900px, la sidebar devient un panneau qui recouvre
  // l'écran plutôt que de disparaître (voir App.css) : sans ce contrôle,
  // la navigation de tout l'espace patient/médecin/administrateur serait
  // inaccessible sur mobile et tablette. Tant qu'il est ouvert, le focus
  // clavier est piégé à l'intérieur (Tab ne doit pas atteindre le
  // contenu masqué par le fond assombri).
  useEffect(() => {
    if (!isMobileMenuOpen) return undefined;

    const sidebar = sidebarRef.current;
    const focusableElements = sidebar
      ? Array.from(sidebar.querySelectorAll(FOCUSABLE_SELECTOR))
      : [];

    // Attend la fin de la transition d'ouverture (voir App.css) avant de
    // déplacer le focus : certains navigateurs ignorent .focus() sur un
    // élément qui vient tout juste de devenir visible. Le délai de repli
    // couvre le cas où la transition ne se déclenche pas (mouvement
    // réduit, focus posé alors que la page est encore en train de finir
    // de se monter).
    const focusFirstElement = () => focusableElements[0]?.focus();
    sidebar.addEventListener("transitionend", focusFirstElement, { once: true });
    const fallbackFocusTimer = setTimeout(focusFirstElement, 400);

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        closeMobileMenu();
        return;
      }

      if (event.key !== "Tab" || focusableElements.length === 0) return;

      const first = focusableElements[0];
      const last = focusableElements[focusableElements.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      sidebar.removeEventListener("transitionend", focusFirstElement);
      clearTimeout(fallbackFocusTimer);
    };
  }, [isMobileMenuOpen, closeMobileMenu]);

  // Déconnexion en cours : ProtectedRoute redirige au rendu suivant.
  if (!user) return null;

  return (
    <div className="dashboard-layout">
      <a href="#contenu" className="skip-link">
        Aller au contenu
      </a>

      <Sidebar
        menu={MENUS[user.role] || []}
        isMobileMenuOpen={isMobileMenuOpen}
        sidebarRef={sidebarRef}
        onClose={closeMobileMenu}
        onLogout={handleLogout}
      />

      <div className="dashboard-content">
        <header className="dashboard-header">
          <button
            ref={menuToggleRef}
            type="button"
            className="icon-button mobile-menu-toggle"
            onClick={() => setIsMobileMenuOpen(true)}
            aria-label="Ouvrir le menu"
            aria-expanded={isMobileMenuOpen}
          >
            <ListIcon size={22} aria-hidden="true" />
          </button>

          <div className="dashboard-user">
            <NotificationBell role={user.role} />

            <div className="dashboard-user-name">
              <strong>
                {user.firstname} {user.lastname}
              </strong>
              <span>{ROLE_LABELS[user.role]}</span>
            </div>

            <Avatar
              avatarUrl={user.avatar_url}
              firstname={user.firstname}
              lastname={user.lastname}
            />
          </div>
        </header>

        <main className="dashboard-main" id="contenu" tabIndex={-1}>
          <div className="page-heading">
            <div>
              <h1>{title}</h1>
              {subtitle && <p>{subtitle}</p>}
            </div>
            {actions}
          </div>

          {children}
        </main>
      </div>
    </div>
  );
}

export default DashboardLayout;
