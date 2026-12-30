import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowCounterClockwiseIcon, PaperPlaneRightIcon, XIcon } from "@phosphor-icons/react";

import StatusBadge from "../components/common/StatusBadge";
import useChatbot from "./useChatbot";

const isTouchScreen = () => window.matchMedia?.("(pointer: coarse)").matches;

function ChatOption({ option, onChoose, onFollowLink }) {
  const className = `chatbot-option${option.tone ? ` ${option.tone}` : ""}`;

  if (option.to) {
    return (
      <Link to={option.to} className={className} onClick={() => onFollowLink(option.to)}>
        {option.label}
      </Link>
    );
  }

  return (
    <button type="button" className={className} onClick={() => onChoose(option)}>
      {option.label}
      {option.detail && <small>{option.detail}</small>}
    </button>
  );
}

function ChatPanel({ isOpen, isGuest, onClose, onFollowLink }) {
  const { messages, isBusy, choose, send, restart } = useChatbot({ isGuest });
  const [draft, setDraft] = useState("");
  const logRef = useRef(null);
  const inputRef = useRef(null);

  // Sur un écran tactile, viser le champ ouvrirait aussitôt le clavier.
  useEffect(() => {
    if (!isOpen) return;
    const target = isTouchScreen() ? logRef.current : inputRef.current;
    target.focus({ preventScroll: true });
  }, [isOpen]);

  useEffect(() => {
    logRef.current.scrollTop = logRef.current.scrollHeight;
  }, [messages, isBusy, isGuest, isOpen]);

  const handleSubmit = (event) => {
    event.preventDefault();
    if (isBusy || !draft.trim()) return;
    send(draft);
    setDraft("");
  };

  // Le bouton choisi disparaît : sans cela, le focus clavier serait perdu.
  const handleChoose = (option) => {
    logRef.current.focus({ preventScroll: true });
    choose(option);
  };

  const lastMessage = messages[messages.length - 1];
  const options = (isGuest && lastMessage.guestOptions) || lastMessage.options || [];

  return (
    <section
      className="chatbot-panel"
      role="dialog"
      aria-label="Assistant MediConnect"
      hidden={!isOpen}
      onKeyDown={(event) => {
        if (event.key === "Escape") onClose();
      }}
    >
      <header className="chatbot-header">
        <div>
          <h2>Assistant</h2>
          <p>Réponses automatiques, pas d’avis médical. Urgence : 15</p>
        </div>
        <button
          type="button"
          className="icon-button"
          onClick={restart}
          disabled={isBusy}
          aria-label="Recommencer la conversation"
        >
          <ArrowCounterClockwiseIcon size={20} aria-hidden="true" />
        </button>
        <button type="button" className="icon-button" onClick={onClose} aria-label="Fermer l’assistant">
          <XIcon size={20} aria-hidden="true" />
        </button>
      </header>

      <div className="chatbot-log" ref={logRef} role="log" aria-label="Conversation" tabIndex={-1}>
        {messages.map((message) => (
          <div
            key={message.id}
            className={`chatbot-message ${message.from}${message.isAlert ? " alert" : ""}`}
          >
            <span className="visually-hidden">
              {message.from === "bot" ? "Assistant : " : "Vous : "}
            </span>
            <p>{(isGuest && message.guestText) || message.text}</p>
            {message.items && (
              <ul>
                {message.items.map((item) => (
                  <li key={item.id}>
                    {item.text}
                    <StatusBadge status={item.status} />
                  </li>
                ))}
              </ul>
            )}
          </div>
        ))}

        {isBusy ? (
          <p className="chatbot-typing">Je cherche…</p>
        ) : (
          options.length > 0 && (
            <div className="chatbot-options" role="group" aria-label="Réponses proposées">
              {options.map((option, index) => (
                <ChatOption
                  key={`${lastMessage.id}-${index}`}
                  option={option}
                  onChoose={handleChoose}
                  onFollowLink={onFollowLink}
                />
              ))}
            </div>
          )
        )}
      </div>

      <form className="chatbot-form" onSubmit={handleSubmit}>
        <label htmlFor="chatbot-input" className="visually-hidden">
          Votre message
        </label>
        <input
          id="chatbot-input"
          ref={inputRef}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder="Écrivez votre question"
          maxLength={200}
          autoComplete="off"
        />
        <button type="submit" className="icon-button" disabled={isBusy || !draft.trim()} aria-label="Envoyer">
          <PaperPlaneRightIcon size={20} weight="fill" aria-hidden="true" />
        </button>
      </form>
    </section>
  );
}

export default ChatPanel;
