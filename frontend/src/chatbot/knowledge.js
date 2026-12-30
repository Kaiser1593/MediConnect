// src/chatbot/knowledge.js
// Ce que l'assistant sait reconnaître et répondre. Tout se passe dans le
// navigateur : aucune IA, aucun message envoyé à un service extérieur.

// Sans accents, sans ponctuation, en minuscules : "Où est mon RDV ?"
// devient "ou est mon rdv".
export const normalize = (text) =>
  text
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replace(/œ/g, "oe")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

const MENU = { label: "Autre question", action: "menu" };
const SEARCH = { label: "Prendre rendez-vous", action: "chooseSpecialty" };

// Toujours testé en premier : un message inquiétant ne doit jamais tomber
// dans un parcours de réservation.
const DISTRESS = /\b(suicid\w*|en finir|envie de mourir|veux mourir|me tuer|me faire du mal)\b/;
const EMERGENCY = new RegExp(
  [
    "\\b(urgences?|urgent|samu|infarctus|avc|inconsciente?|hemorragie|etouffe\\w*|overdose)\\b",
    "\\b(mal|douleurs?|serre\\w*) .{0,15}(poitrine|thorax|thoracique)",
    "\\bdouleurs? thoracique",
    "\\brespire (plus|pas|mal)\\b",
    "\\b(mal|difficultes?|peine) a respirer\\b",
    "\\b(saigne|sang) beaucoup\\b",
  ].join("|"),
);

export const findAlert = (text) => {
  const normalized = normalize(text);

  if (DISTRESS.test(normalized)) {
    return "Vous n’êtes pas seul. Appelez le 3114, le numéro national de prévention du suicide : gratuit, jour et nuit. En danger immédiat, appelez le 15 ou le 112.";
  }

  if (EMERGENCY.test(normalized)) {
    return "Si c’est une urgence, appelez tout de suite le 15 (SAMU) ou le 112. Par SMS, si vous entendez ou parlez difficilement : le 114. MediConnect ne traite pas les urgences.";
  }

  return null;
};

// L'ordre compte : le premier sujet reconnu l'emporte. Un sujet mène soit à
// un parcours (action), soit à une réponse toute prête (text + options).
const TOPICS = [
  {
    pattern: /\b(supprim\w*|efface\w*|ferme\w*) .{0,12}compte|\brgpd\b|\bmes donnees\b|\bdonnees personnelles\b/,
    text: "Dans « Mon profil », vous pouvez télécharger une copie de vos données ou supprimer votre compte.",
    options: [{ label: "Ouvrir mon profil", to: "/patient/profil" }, MENU],
  },
  {
    pattern: /\bmot de passe|\bmdp\b/,
    text: "Mot de passe oublié ? Demandez un lien par e-mail pour en choisir un nouveau.",
    options: [{ label: "Réinitialiser mon mot de passe", to: "/mot-de-passe-oublie" }, MENU],
  },
  { pattern: /\b(annul\w*|decommand\w*)\b/, action: "chooseCancellation" },
  {
    pattern: /\b(deplac\w*|report\w*|decal\w*|replanifi\w*|(chang|modifi)\w* .{0,20}(rdv|rendez vous|date|heure|creneau))\b/,
    action: "chooseReschedule",
  },
  {
    pattern: /\b(ordonnances?|documents?|comptes? rendus?|certificats?)\b/,
    text: "Les ordonnances et comptes rendus remis par vos médecins sont dans « Mes documents ». Seuls vous et le médecin concerné y avez accès.",
    options: [{ label: "Voir mes documents", to: "/patient/documents" }, MENU],
  },
  {
    pattern: /\b(rappels?|notifications?|agenda|calendrier)\b/,
    text: "Vous êtes prévenu dans l’application la veille de chaque rendez-vous confirmé. Depuis « Mes rendez-vous », le bouton « Agenda » l’ajoute aussi à votre calendrier.",
    options: [{ label: "Ouvrir mes rendez-vous", to: "/patient/rendez-vous" }, MENU],
  },
  {
    pattern: /\bfavoris?\b/,
    text: "Appuyez sur le cœur d’un médecin pour l’ajouter à vos favoris et le retrouver plus vite.",
    options: [{ label: "Voir mes favoris", to: "/patient/medecins?favoris" }, MENU],
  },
  {
    pattern: /\b(avis(?! medical)|noter|notes?)\b/,
    text: "Une fois la consultation terminée, vous pouvez noter le médecin depuis l’historique de « Mes rendez-vous ».",
    options: [{ label: "Ouvrir mes rendez-vous", to: "/patient/rendez-vous" }, MENU],
  },
  {
    pattern: /\b(prix|tarifs?|coute\w*|combien|pay\w*|paiement|rembours\w*|carte vitale)\b/,
    text: "Chaque médecin fixe son tarif, affiché sur sa fiche s’il l’a renseigné. Aucun paiement n’est demandé à la réservation.",
    options: [SEARCH, MENU],
  },
  {
    pattern: /\b(je suis|inscri\w*|compte) .{0,12}(medecin|docteur|praticien)\b/,
    text: "Créez un compte médecin : il est vérifié avant d’apparaître aux patients.",
    options: [{ label: "Créer un compte médecin", to: "/inscription?profil=medecin" }, MENU],
  },
  {
    pattern: /\b(inscri\w*|creer .{0,8}compte|connect\w*|connexion)\b/,
    text: "Il faut un compte pour réserver. Chercher un médecin et voir ses créneaux ici n’en demande pas.",
    options: [
      { label: "Créer un compte", to: "/inscription" },
      { label: "Se connecter", to: "/connexion" },
      MENU,
    ],
  },
  {
    pattern: /\b(mes|mon|prochains?) (prochains? )?(rdv|rendez vous)\b/,
    action: "listAppointments",
  },
  {
    pattern: /\b(confirm\w*|en attente|valid\w*)\b/,
    text: "Après votre demande, le créneau vous est réservé et le médecin doit confirmer. Vous recevez une notification dès sa réponse.",
    options: [{ label: "Voir mes rendez-vous", action: "listAppointments" }, MENU],
  },
];

const BOOKING = /\b(rdv|rendez vous|reserv\w*|consult\w*|creneaux?|medecins?|docteurs?|specialistes?|disponib\w*)\b/;
const SYMPTOM = /\b(mal|douleurs?|fievre|symptomes?|malade|tousse|toux|vomi\w*|vertiges?|boutons?|diagnostic|avis medical|medicaments?|traitement)\b/;
const COURTESY = /^(merci|super|parfait|top|au revoir|bonne journee)\b/;
const GREETING = /^(bonjour|bonsoir|salut|coucou|hello|menu|aide)\b/;

export const findTopic = (text) => {
  const normalized = normalize(text);
  return TOPICS.find(({ pattern }) => pattern.test(normalized)) || null;
};

export const findGeneralTopic = (text) => {
  const normalized = normalize(text);

  if (SYMPTOM.test(normalized)) {
    return {
      text: "Je ne peux pas donner d’avis médical. Un médecin généraliste est un bon premier interlocuteur. Si votre état vous inquiète ou s’aggrave, appelez le 15.",
      options: [
        { label: "Voir les généralistes", action: "searchDoctors", payload: { specialty: "Médecine générale" } },
        MENU,
      ],
    };
  }

  if (BOOKING.test(normalized)) return { action: "chooseSpecialty" };
  if (COURTESY.test(normalized)) return { text: "Avec plaisir. Je reste là si besoin.", options: [MENU] };
  if (GREETING.test(normalized)) return { action: "menu" };
  return null;
};

// "dermato", "dermatologue" et "Dermatologie" partagent le même début.
// "Médecine" est écarté, sinon tout "médecin" désignerait un généraliste.
const STEM_LENGTH = 5;

export const findSpecialties = (text, specialties) => {
  const words = normalize(text).split(" ");

  return specialties.filter(({ name }) =>
    normalize(name)
      .split(" ")
      .filter((word) => word !== "medecine" && word.length >= 3)
      .some((word) => {
        const stem = word.slice(0, STEM_LENGTH);
        return words.some((candidate) =>
          stem.length < STEM_LENGTH ? candidate === stem : candidate.startsWith(stem),
        );
      }),
  );
};

const NAME = "\\p{Lu}[\\p{L}'’-]+(?:\\s\\p{Lu}[\\p{L}'’-]+)*";
const CITY_PATTERN = new RegExp(`(?:^|\\s)(?:à|sur|vers)\\s(${NAME})`, "u");
const DOCTOR_PATTERN = new RegExp(`\\b(?:[Dd]octeur|[Dd]r\\.?)\\s(${NAME})`, "u");
const SHORT_DOCTOR_PATTERN = /\bdr\.?\s([\p{L}'’-]+)/iu;

export const findCity = (text) => text.match(CITY_PATTERN)?.[1] || null;

export const findDoctorName = (text) =>
  (text.match(DOCTOR_PATTERN) || text.match(SHORT_DOCTOR_PATTERN))?.[1] || null;
