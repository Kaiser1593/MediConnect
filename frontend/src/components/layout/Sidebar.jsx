// src/components/layout/Sidebar.jsx
// Navigation latérale des trois espaces protégés. DashboardLayout garde
// l'état (ouverture mobile, piège de focus) et la déconnexion.

import { NavLink } from "react-router-dom";
import { SignOutIcon, XIcon } from "@phosphor-icons/react";

import Logo from "../common/Logo";

function Sidebar({ menu, isMobileMenuOpen, sidebarRef, onClose, onLogout }) {
  return (
    <>
      {isMobileMenuOpen && (
        <div className="sidebar-backdrop" onClick={onClose} aria-hidden="true" />
      )}

      <aside ref={sidebarRef} className={`sidebar${isMobileMenuOpen ? " mobile-open" : ""}`}>
        <div className="sidebar-top">
          <Logo onClick={onClose} />

          <button
            type="button"
            className="icon-button sidebar-close"
            onClick={onClose}
            aria-label="Fermer le menu"
          >
            <XIcon size={20} aria-hidden="true" />
          </button>
        </div>

        <nav className="sidebar-navigation" aria-label="Navigation principale">
          {menu.map(({ path, label, icon: Icon }) => (
            <NavLink
              key={path}
              to={path}
              className={({ isActive }) => `sidebar-link${isActive ? " active" : ""}`}
              onClick={onClose}
            >
              <Icon size={21} aria-hidden="true" />
              {label}
            </NavLink>
          ))}
        </nav>

        <button type="button" className="sidebar-link sidebar-logout" onClick={onLogout}>
          <SignOutIcon size={21} aria-hidden="true" />
          Se déconnecter
        </button>
      </aside>
    </>
  );
}

export default Sidebar;
