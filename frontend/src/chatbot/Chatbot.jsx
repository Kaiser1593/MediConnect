// src/chatbot/Chatbot.jsx
// Bouton d'aide flottant, pour les visiteurs et les patients. Le panneau
// n'est téléchargé qu'à la première ouverture, puis reste monté (masqué)
// pour conserver la conversation d'une page à l'autre.

import { lazy, Suspense, useRef, useState } from "react";
import { ChatCircleDotsIcon } from "@phosphor-icons/react";

import useAuth from "../hooks/useAuth";
import "./chatbot.css";

const LOGIN_PATHS = ["/connexion", "/inscription"];

const ChatPanel = lazy(() => import("./ChatPanel"));

function Chatbot() {
  const { user, isLoading } = useAuth();
  const launcherRef = useRef(null);
  const [isOpen, setIsOpen] = useState(false);
  const [hasOpened, setHasOpened] = useState(false);
  const [resumesAfterLogin, setResumesAfterLogin] = useState(false);

  // Un visiteur qui se connecte garde sa conversation. En revanche, elle est
  // effacée dès qu'un compte est quitté : elle peut contenir ses rendez-vous.
  const userId = user?.id ?? null;
  const [ownerId, setOwnerId] = useState(userId);
  const [conversationKey, setConversationKey] = useState(0);

  if (userId !== ownerId) {
    setOwnerId(userId);
    if (ownerId !== null) {
      setConversationKey(conversationKey + 1);
      setIsOpen(false);
      setHasOpened(false);
    } else if (resumesAfterLogin) {
      setIsOpen(true);
    }
    setResumesAfterLogin(false);
  }

  if (isLoading || (user && user.role !== "patient")) return null;

  const open = () => {
    setHasOpened(true);
    setIsOpen(true);
  };

  const close = () => {
    setIsOpen(false);
    // Le bouton est masqué tant que le panneau est ouvert : on attend son
    // retour à l'écran pour lui rendre le focus.
    requestAnimationFrame(() => launcherRef.current?.focus());
  };

  // La page ouverte ne doit pas rester cachée derrière le panneau.
  const handleFollowLink = (path) => {
    setIsOpen(false);
    setResumesAfterLogin(LOGIN_PATHS.includes(path));
  };

  return (
    <>
      <button
        ref={launcherRef}
        type="button"
        className="button button-primary chatbot-launcher"
        onClick={open}
        hidden={isOpen}
      >
        <ChatCircleDotsIcon size={24} aria-hidden="true" />
        Besoin d’aide ?
      </button>

      {hasOpened && (
        <Suspense fallback={null}>
          <ChatPanel
            key={conversationKey}
            isOpen={isOpen}
            isGuest={!user}
            onClose={close}
            onFollowLink={handleFollowLink}
          />
        </Suspense>
      )}
    </>
  );
}

export default Chatbot;
