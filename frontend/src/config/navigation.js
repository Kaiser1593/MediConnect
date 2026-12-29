// src/config/navigation.js
// Menu de chaque espace, à un seul endroit : DashboardLayout choisit le
// bon à partir du rôle de l'utilisateur connecté.

import {
  CalendarDotsIcon,
  ChartBarIcon,
  ClipboardTextIcon,
  ClockIcon,
  FileTextIcon,
  GearSixIcon,
  HouseIcon,
  MagnifyingGlassIcon,
  StethoscopeIcon,
  UserIcon,
  UsersThreeIcon,
} from "@phosphor-icons/react";

export const ROLE_LABELS = {
  patient: "Patient",
  doctor: "Médecin",
  admin: "Administrateur",
};

export const MENUS = {
  patient: [
    { label: "Accueil", path: "/patient/dashboard", icon: HouseIcon },
    { label: "Trouver un médecin", path: "/patient/medecins", icon: MagnifyingGlassIcon },
    { label: "Mes rendez-vous", path: "/patient/rendez-vous", icon: CalendarDotsIcon },
    { label: "Mes documents", path: "/patient/documents", icon: FileTextIcon },
    { label: "Mon profil", path: "/patient/profil", icon: UserIcon },
  ],
  doctor: [
    { label: "Ma journée", path: "/doctor/dashboard", icon: HouseIcon },
    { label: "Mon agenda", path: "/doctor/agenda", icon: CalendarDotsIcon },
    { label: "Mes patients", path: "/doctor/patients", icon: UsersThreeIcon },
    { label: "Disponibilités", path: "/doctor/disponibilites", icon: ClockIcon },
    { label: "Mon profil", path: "/doctor/profil", icon: UserIcon },
  ],
  admin: [
    { label: "Vue d’ensemble", path: "/admin/dashboard", icon: HouseIcon },
    { label: "Patients", path: "/admin/patients", icon: UsersThreeIcon },
    { label: "Médecins", path: "/admin/medecins", icon: StethoscopeIcon },
    { label: "Rendez-vous", path: "/admin/rendez-vous", icon: CalendarDotsIcon },
    { label: "Statistiques", path: "/admin/statistiques", icon: ChartBarIcon },
    { label: "Journaux", path: "/admin/journaux", icon: ClipboardTextIcon },
    { label: "Paramètres", path: "/admin/parametres", icon: GearSixIcon },
  ],
};
