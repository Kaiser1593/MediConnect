// backend/utils/calendar.js
// Construit un fichier iCalendar (RFC 5545) pour un rendez-vous. Écrit à
// la main plutôt qu'avec une dépendance : un seul événement, sans
// récurrence.

const TIMEZONE = "Europe/Paris";

// Règles de changement d'heure, exigées par la norme dès qu'un TZID est
// utilisé (Outlook refuse le fichier sans ce bloc).
const VTIMEZONE = [
  "BEGIN:VTIMEZONE",
  `TZID:${TIMEZONE}`,
  "BEGIN:DAYLIGHT",
  "TZOFFSETFROM:+0100",
  "TZOFFSETTO:+0200",
  "TZNAME:CEST",
  "DTSTART:19700329T020000",
  "RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU",
  "END:DAYLIGHT",
  "BEGIN:STANDARD",
  "TZOFFSETFROM:+0200",
  "TZOFFSETTO:+0100",
  "TZNAME:CET",
  "DTSTART:19701025T030000",
  "RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU",
  "END:STANDARD",
  "END:VTIMEZONE",
];

const escapeText = (value) =>
  String(value)
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r\n|\r|\n/g, "\\n");

// Une ligne ne doit pas dépasser 75 octets (et non 75 caractères : un
// "é" en occupe deux). La suite commence par une espace.
const foldLine = (line) => {
  const parts = [];
  let current = "";
  let limit = 75;

  for (const character of line) {
    if (Buffer.byteLength(current + character) > limit) {
      parts.push(current);
      current = "";
      limit = 74;
    }
    current += character;
  }

  parts.push(current);
  return parts.join("\r\n ");
};

const toLocalStamp = (date, time) =>
  `${date.replace(/-/g, "")}T${time.replace(/:/g, "").slice(0, 6).padEnd(6, "0")}`;

const formatLocation = ({ address, postal_code: postalCode, city }) =>
  [address, [postalCode, city].filter(Boolean).join(" ")].filter(Boolean).join(", ");

const buildAppointmentCalendar = (appointment, { forPatient, now = new Date() }) => {
  const summary = forPatient
    ? `Rendez-vous ${appointment.doctor_name}`
    : `Consultation ${appointment.patient_name}`;
  const location = formatLocation(appointment);
  const description = forPatient
    ? [appointment.specialty, "Réservé sur MediConnect."].filter(Boolean).join("\n")
    : appointment.reason;

  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//MediConnect//Rendez-vous//FR",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    ...VTIMEZONE,
    "BEGIN:VEVENT",
    // UID stable : réimporter le fichier met l'événement à jour au lieu
    // d'en créer un second.
    `UID:rendez-vous-${appointment.id}@mediconnect`,
    `DTSTAMP:${now.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "")}`,
    `DTSTART;TZID=${TIMEZONE}:${toLocalStamp(appointment.scheduled_on, appointment.start_time)}`,
    `DTEND;TZID=${TIMEZONE}:${toLocalStamp(appointment.scheduled_on, appointment.end_time)}`,
    `SUMMARY:${escapeText(summary)}`,
    ...(location ? [`LOCATION:${escapeText(location)}`] : []),
    ...(description ? [`DESCRIPTION:${escapeText(description)}`] : []),
    `STATUS:${appointment.status === "pending" ? "TENTATIVE" : "CONFIRMED"}`,
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    `DESCRIPTION:${escapeText(summary)}`,
    "TRIGGER:-PT2H",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ];

  return `${lines.map(foldLine).join("\r\n")}\r\n`;
};

module.exports = { buildAppointmentCalendar, formatLocation };
