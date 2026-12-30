// src/chatbot/useChatbot.js
// Déroulé de la conversation. Chaque bouton porte un nom d'action et ses
// données : rien n'est réservé ni annulé sans le bouton de confirmation.

import { useRef, useState } from "react";

import api from "../services/api";
import { announceAppointmentsChanged } from "../utils/appointmentEvents";
import { REASON_LABELS, splitAppointments } from "../utils/appointments";
import { formatLongDate, formatPrice, formatTime, plural, toIsoDate } from "../utils/format";
import {
  findAlert,
  findCity,
  findDoctorName,
  findGeneralTopic,
  findSpecialties,
  findTopic,
  normalize,
} from "./knowledge";

const DOCTORS_SHOWN = 5;
const LAST_WEEK_INDEX = 7; // même limite que la page de réservation
const WEEKS_PER_SEARCH = 4;

const MENU_OPTIONS = [
  { label: "Prendre rendez-vous", action: "chooseSpecialty" },
  { label: "Voir mes rendez-vous", action: "listAppointments" },
  { label: "Annuler un rendez-vous", action: "chooseCancellation" },
  { label: "Déplacer un rendez-vous", action: "chooseReschedule" },
];
const MENU = { label: "Autre question", action: "menu" };
const LOGIN_OPTIONS = [
  { label: "Se connecter", to: "/connexion" },
  { label: "Créer un compte", to: "/inscription" },
];

const WELCOME = {
  id: 0,
  from: "bot",
  text: "Bonjour ! Je peux vous aider à prendre, déplacer ou annuler un rendez-vous, et répondre à vos questions sur MediConnect.",
  options: MENU_OPTIONS,
};

const describe = (appointment) =>
  `${formatLongDate(appointment.scheduled_on)} à ${formatTime(appointment.start_time)}, avec ${appointment.doctor_name}`;

const getWeek = (weekIndex) =>
  Array.from({ length: 7 }, (_, index) => {
    const date = new Date();
    date.setDate(date.getDate() + weekIndex * 7 + index);
    return toIsoDate(date);
  });

// Premiers jours où il reste de la place, une semaine à la fois.
const findFreeDays = async (doctorId, firstWeek) => {
  const lastWeek = Math.min(firstWeek + WEEKS_PER_SEARCH - 1, LAST_WEEK_INDEX);

  for (let week = firstWeek; week <= lastWeek; week += 1) {
    const responses = await Promise.all(
      getWeek(week).map((date) =>
        api.get(`/doctors/${doctorId}/availability`, { params: { date } }),
      ),
    );
    const days = responses
      .map((response) => response.data)
      .filter(({ slots }) => slots.length > 0);

    if (days.length > 0) return { days, week };
  }

  return { days: [], week: lastWeek };
};

function useChatbot({ isGuest }) {
  const [messages, setMessages] = useState([WELCOME]);
  const [isBusy, setIsBusy] = useState(false);
  const isBusyRef = useRef(false);
  const nextIdRef = useRef(1);
  const specialtiesRef = useRef(null);

  const add = (message) => {
    const id = nextIdRef.current;
    nextIdRef.current += 1;
    setMessages((previous) => [...previous, { id, ...message }]);
  };

  // guestText et guestOptions remplacent le reste tant que le visiteur n'est
  // pas connecté : après sa connexion, le même message devient utilisable.
  const say = (text, options = [MENU], extra = {}) => add({ from: "bot", text, options, ...extra });

  const loadSpecialties = async () => {
    if (!specialtiesRef.current) {
      const response = await api.get("/specialties");
      specialtiesRef.current = response.data.specialties;
    }
    return specialtiesRef.current;
  };

  const askLogin = (option) =>
    say("Vous êtes connecté, on peut continuer.", [option, MENU], {
      guestText: "Connectez-vous d’abord pour accéder à vos rendez-vous.",
      guestOptions: LOGIN_OPTIONS,
    });

  const loadUpcoming = async () => {
    const response = await api.get("/appointments");
    return splitAppointments(response.data.appointments).upcoming;
  };

  const sayNoAppointment = () =>
    say("Vous n’avez aucun rendez-vous à venir.", [MENU_OPTIONS[0], MENU]);

  // Sans réponse du serveur, l'opération a pu aboutir quand même : on ne
  // propose pas de recommencer à l'aveugle.
  const sayFailure = (error, fallbackText, options) => {
    if (!error.response) {
      say(
        "Je n’ai pas reçu de réponse du serveur. Vérifiez vos rendez-vous avant de recommencer.",
        [MENU_OPTIONS[1], MENU],
      );
      return;
    }
    say(error.response.data?.message || fallbackText, options);
  };

  const actions = {
    menu: () => say("Que voulez-vous faire ? Vous pouvez aussi écrire votre question.", MENU_OPTIONS),

    chooseSpecialty: async () => {
      const specialties = await loadSpecialties();
      say(
        "Quel type de médecin cherchez-vous ?",
        specialties.map(({ name }) => ({
          label: name,
          action: "searchDoctors",
          payload: { specialty: name },
        })),
      );
    },

    searchDoctors: async ({ specialty, city, search, anyCity }) => {
      const params = { specialty, city, search };
      const response = await api.get("/doctors", { params: { ...params, limit: 50 } });
      const { doctors, pagination } = response.data;

      if (doctors.length === 0) {
        const options = [{ label: "Autre spécialité", action: "chooseSpecialty" }, MENU];
        if (city) {
          options.unshift({
            label: "Chercher dans toutes les villes",
            action: "searchDoctors",
            payload: { specialty, search, anyCity: true },
          });
        }
        say(`Je n’ai trouvé aucun médecin${city ? ` à ${city}` : ""} pour cette recherche.`, options);
        return;
      }

      const cities = [...new Set(doctors.map((doctor) => doctor.city).filter(Boolean))].sort();

      if (!city && !search && !anyCity && cities.length > 1) {
        say(
          "Dans quelle ville ? Choisissez ou écrivez-la.",
          [
            ...cities.slice(0, 8).map((name) => ({
              label: name,
              action: "searchDoctors",
              payload: { specialty, city: name },
            })),
            { label: "Peu importe", action: "searchDoctors", payload: { specialty, anyCity: true } },
          ],
          { expectsCityFor: { specialty } },
        );
        return;
      }

      const options = doctors.slice(0, DOCTORS_SHOWN).map((doctor) => ({
        label: doctor.full_name,
        detail: [doctor.specialty, doctor.city, formatPrice(doctor.consultation_price)]
          .filter(Boolean)
          .join(" · "),
        action: "chooseDay",
        payload: { doctor: { id: doctor.doctor_id, name: doctor.full_name } },
      }));

      if (pagination.total > DOCTORS_SHOWN) {
        const filters = Object.entries(params).filter(([, value]) => value);
        options.push({
          label: `Voir les ${pagination.total} médecins`,
          to: `/patient/medecins?${new URLSearchParams(filters)}`,
        });
      }

      say(
        doctors.length === 1 ? "J’ai trouvé un médecin :" : "Quel médecin vous convient ?",
        [...options, MENU],
      );
    },

    chooseDay: async ({ doctor, week = 0 }) => {
      const { days, week: foundWeek } = await findFreeDays(doctor.id, week);
      const others = [];

      if (foundWeek < LAST_WEEK_INDEX) {
        others.push({
          label: "Plus tard",
          action: "chooseDay",
          payload: { doctor, week: foundWeek + 1 },
        });
      }
      others.push({ label: "Autre médecin", action: "chooseSpecialty" });

      if (days.length === 0) {
        say(`Je ne vois pas de créneau libre chez ${doctor.name} sur cette période.`, others);
        return;
      }

      say(`Voici les prochains jours libres chez ${doctor.name} :`, [
        ...days.map(({ date, slots }) => ({
          label: formatLongDate(date),
          detail: plural(slots.length, "créneau", "créneaux"),
          action: "chooseTime",
          payload: { doctor, date, slots },
        })),
        ...others,
      ]);
    },

    chooseTime: ({ doctor, date, slots }) =>
      say(`${formatLongDate(date)}, à quelle heure ?`, [
        ...slots.map((time) => ({
          label: formatTime(time),
          action: "chooseReason",
          payload: { doctor, date, time },
        })),
        { label: "Autre jour", action: "chooseDay", payload: { doctor } },
      ]),

    chooseReason: (booking) =>
      say(
        "Pour quelle raison consultez-vous ?",
        Object.values(REASON_LABELS).map((reason) => ({
          label: reason,
          action: "reviewBooking",
          payload: { ...booking, reason },
        })),
      ),

    reviewBooking: (booking) => {
      const { doctor, date, time, reason } = booking;
      const summary = `${formatLongDate(date)} à ${formatTime(time)}, avec ${doctor.name}. Motif : ${reason}.`;

      say(
        `${summary} Je réserve ?`,
        [
          { label: "Confirmer le rendez-vous", action: "book", payload: booking, tone: "primary" },
          { label: "Changer l’horaire", action: "chooseDay", payload: { doctor } },
          { label: "Laisser tomber", action: "menu" },
        ],
        {
          guestText: `${summary} Connectez-vous pour confirmer : je garde votre choix ici. Le créneau n’est pas encore réservé.`,
          guestOptions: LOGIN_OPTIONS,
        },
      );
    },

    book: async ({ doctor, date, time, reason }) => {
      try {
        await api.post("/appointments", {
          doctorId: doctor.id,
          scheduledOn: date,
          startTime: time,
          reason,
        });
      } catch (error) {
        sayFailure(error, "La réservation a échoué.", [
          { label: "Choisir un autre créneau", action: "chooseDay", payload: { doctor } },
          MENU,
        ]);
        return;
      }

      announceAppointmentsChanged();
      say(
        `C’est noté : ${formatLongDate(date)} à ${formatTime(time)}, avec ${doctor.name}. Vous recevrez une notification dès que le médecin aura confirmé.`,
        [{ label: "Ouvrir mes rendez-vous", to: "/patient/rendez-vous" }, MENU],
      );
    },

    listAppointments: async () => {
      if (isGuest) {
        askLogin(MENU_OPTIONS[1]);
        return;
      }

      const upcoming = await loadUpcoming();
      if (upcoming.length === 0) {
        sayNoAppointment();
        return;
      }

      say(
        upcoming.length === 1 ? "Votre prochain rendez-vous :" : "Vos rendez-vous à venir :",
        [{ label: "Ouvrir mes rendez-vous", to: "/patient/rendez-vous" }, ...MENU_OPTIONS.slice(2), MENU],
        {
          items: upcoming.map((appointment) => ({
            id: appointment.id,
            text: describe(appointment),
            status: appointment.status,
          })),
        },
      );
    },

    chooseCancellation: async () => {
      if (isGuest) {
        askLogin(MENU_OPTIONS[2]);
        return;
      }

      const upcoming = await loadUpcoming();
      if (upcoming.length === 0) {
        sayNoAppointment();
        return;
      }

      say("Quel rendez-vous voulez-vous annuler ?", [
        ...upcoming.map((appointment) => ({
          label: describe(appointment),
          action: "reviewCancellation",
          payload: { id: appointment.id, summary: describe(appointment) },
        })),
        { label: "Aucun", action: "menu" },
      ]);
    },

    reviewCancellation: ({ id, summary }) =>
      say(`Annuler ce rendez-vous ? ${summary}. Le créneau sera proposé à d’autres patients.`, [
        { label: "Oui, annuler", action: "cancel", payload: { id, summary }, tone: "danger" },
        { label: "Non, le garder", action: "menu" },
      ]),

    cancel: async ({ id, summary }) => {
      try {
        await api.patch(`/appointments/${id}/cancel`);
      } catch (error) {
        sayFailure(error, "L’annulation a échoué.", [MENU_OPTIONS[1], MENU]);
        return;
      }

      announceAppointmentsChanged();
      say(`Rendez-vous annulé : ${summary}. Le médecin est prévenu.`, [MENU_OPTIONS[0], MENU]);
    },

    chooseReschedule: async () => {
      if (isGuest) {
        askLogin(MENU_OPTIONS[3]);
        return;
      }

      const upcoming = await loadUpcoming();
      if (upcoming.length === 0) {
        sayNoAppointment();
        return;
      }

      say("Quel rendez-vous voulez-vous déplacer ? J’ouvre la page pour choisir le nouveau créneau.", [
        ...upcoming.map((appointment) => ({
          label: describe(appointment),
          to: `/patient/reservation/${appointment.doctor_id}?replanifier=${appointment.id}`,
        })),
        { label: "Aucun", action: "menu" },
      ]);
    },
  };

  // Une seule opération à la fois : un double clic ne réserve pas deux fois.
  const runExclusive = async (task, retry) => {
    if (isBusyRef.current) return;
    isBusyRef.current = true;
    setIsBusy(true);

    try {
      await task();
    } catch {
      say("Je n’arrive pas à joindre le serveur.", [{ label: "Réessayer", ...retry }, MENU]);
    } finally {
      isBusyRef.current = false;
      setIsBusy(false);
    }
  };

  const choose = (option) => {
    if (isBusyRef.current) return;
    add({ from: "user", text: option.label });

    if (option.action) {
      runExclusive(() => actions[option.action](option.payload), {
        action: option.action,
        payload: option.payload,
      });
    }
  };

  const follow = (topic) =>
    topic.action ? actions[topic.action]({}) : say(topic.text, topic.options);

  const answer = async (text, lastMessage) => {
    const alert = findAlert(text);
    if (alert) {
      say(alert, [MENU], { isAlert: true });
      return;
    }

    const topic = findTopic(text);
    if (topic) {
      await follow(topic);
      return;
    }

    const doctorName = findDoctorName(text);
    if (doctorName) {
      await actions.searchDoctors({ search: doctorName });
      return;
    }

    // Si la liste ne charge pas, le reste de la réponse fonctionne quand même.
    const matches = findSpecialties(text, await loadSpecialties().catch(() => []));
    const city = findCity(text) || undefined;

    if (matches.length === 1) {
      await actions.searchDoctors({ specialty: matches[0].name, city });
      return;
    }

    if (matches.length > 1) {
      say(
        "Quelle spécialité ?",
        matches.map(({ name }) => ({
          label: name,
          action: "searchDoctors",
          payload: { specialty: name, city },
        })),
      );
      return;
    }

    const general = findGeneralTopic(text);
    if (general) {
      await follow(general);
      return;
    }

    if (lastMessage.expectsCityFor) {
      await actions.searchDoctors({ ...lastMessage.expectsCityFor, city: city || text });
      return;
    }

    say(
      "Je n’ai pas compris. Essayez avec d’autres mots, par exemple « dermatologue à Lyon », ou choisissez ci-dessous.",
      MENU_OPTIONS,
    );
  };

  const send = (rawText) => {
    const text = rawText.trim();
    if (!text || isBusyRef.current) return;

    const lastMessage = messages[messages.length - 1];
    const options = (isGuest && lastMessage.guestOptions) || lastMessage.options || [];
    const typedOption = options.find(
      (option) => option.action && normalize(option.label) === normalize(text),
    );

    if (typedOption) {
      choose(typedOption);
      return;
    }

    add({ from: "user", text });
    runExclusive(() => answer(text, lastMessage), { action: "chooseSpecialty" });
  };

  const restart = () => {
    if (!isBusyRef.current) setMessages([WELCOME]);
  };

  return { messages, isBusy, choose, send, restart };
}

export default useChatbot;
