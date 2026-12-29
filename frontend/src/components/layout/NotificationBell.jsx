// src/components/layout/NotificationBell.jsx
// Cloche de notifications, présente dans l'en-tête des trois espaces.

import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  BellIcon,
  BellRingingIcon,
  CalendarCheckIcon,
  CalendarPlusIcon,
  CalendarXIcon,
  ClockClockwiseIcon,
  FileTextIcon,
} from "@phosphor-icons/react";

import api from "../../services/api";
import { formatRelativeTime } from "../../utils/format";

const REFRESH_INTERVAL_MS = 60 * 1000;
const DISPLAY_LIMIT = 20;

const TYPE_ICONS = {
  appointment_created: CalendarPlusIcon,
  appointment_confirmed: CalendarCheckIcon,
  appointment_cancelled: CalendarXIcon,
  appointment_rescheduled: ClockClockwiseIcon,
  appointment_reminder: BellRingingIcon,
  document_available: FileTextIcon,
};

const getTarget = (type, role) => {
  if (role === "doctor") return "/doctor/agenda";
  if (role !== "patient") return null;
  return type === "document_available" ? "/patient/documents" : "/patient/rendez-vous";
};

function NotificationBell({ role }) {
  const navigate = useNavigate();
  const containerRef = useRef(null);
  const buttonRef = useRef(null);
  const [notifications, setNotifications] = useState([]);
  const [hasError, setHasError] = useState(false);
  const [isOpen, setIsOpen] = useState(false);

  const load = useCallback(async () => {
    try {
      const response = await api.get("/notifications");
      setNotifications(response.data.notifications);
      setHasError(false);
    } catch {
      setHasError(true);
    }
  }, []);

  // Pas de requête quand l'onglet est en arrière-plan (éco-conception).
  useEffect(() => {
    const refresh = () => {
      if (!document.hidden) load();
    };

    refresh();
    const timer = setInterval(refresh, REFRESH_INTERVAL_MS);
    document.addEventListener("visibilitychange", refresh);

    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [load]);

  useEffect(() => {
    if (!isOpen) return undefined;

    const handlePointerDown = (event) => {
      if (!containerRef.current.contains(event.target)) setIsOpen(false);
    };
    const handleKeyDown = (event) => {
      if (event.key !== "Escape") return;
      setIsOpen(false);
      buttonRef.current.focus();
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  const unreadCount = notifications.filter((item) => !item.is_read).length;

  const markAllAsRead = async () => {
    try {
      await api.patch("/notifications/read-all");
      setNotifications((previous) => previous.map((item) => ({ ...item, is_read: 1 })));
    } catch {
      setHasError(true);
    }
  };

  const openNotification = (notification) => {
    if (!notification.is_read) {
      setNotifications((previous) =>
        previous.map((item) => (item.id === notification.id ? { ...item, is_read: 1 } : item)),
      );
      api.patch(`/notifications/${notification.id}/read`).catch(load);
    }

    setIsOpen(false);
    const target = getTarget(notification.type, role);
    if (target) navigate(target);
  };

  return (
    <div className="notifications" ref={containerRef}>
      <button
        ref={buttonRef}
        type="button"
        className="icon-button notifications-toggle"
        onClick={() => setIsOpen((previous) => !previous)}
        aria-expanded={isOpen}
        aria-label={
          unreadCount > 0
            ? `Notifications, ${unreadCount} non lue${unreadCount > 1 ? "s" : ""}`
            : "Notifications"
        }
      >
        <BellIcon size={22} aria-hidden="true" />
        {unreadCount > 0 && (
          <span className="notifications-count" aria-hidden="true">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <section className="notifications-panel" aria-label="Notifications">
          <header>
            <h2>Notifications</h2>
            {unreadCount > 0 && (
              <button type="button" className="text-button" onClick={markAllAsRead}>
                Tout marquer comme lu
              </button>
            )}
          </header>

          {hasError && (
            <p className="notifications-empty" role="alert">
              Les notifications n’ont pas pu être actualisées.
            </p>
          )}

          {notifications.length === 0 && !hasError ? (
            <p className="notifications-empty">Rien de nouveau pour l’instant.</p>
          ) : (
            <ul>
              {notifications.slice(0, DISPLAY_LIMIT).map((notification) => {
                const Icon = TYPE_ICONS[notification.type] || BellIcon;

                return (
                  <li key={notification.id}>
                    <button
                      type="button"
                      className={notification.is_read ? "" : "unread"}
                      onClick={() => openNotification(notification)}
                    >
                      <Icon size={20} aria-hidden="true" />
                      <span>
                        <strong>
                          {notification.title}
                          {!notification.is_read && (
                            <span className="visually-hidden"> (non lue)</span>
                          )}
                        </strong>
                        <span>{notification.message}</span>
                        <small>{formatRelativeTime(notification.created_at)}</small>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}

export default NotificationBell;
