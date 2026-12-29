// backend/services/reminderService.js
// Rappel envoyé la veille d'un rendez-vous confirmé : notification dans
// l'application, et e-mail si REMINDER_EMAILS_ENABLED=true. L'e-mail est
// désactivé par défaut pour qu'un serveur de développement branché sur de
// vraies données n'écrive jamais à de vrais patients.

const appointmentModel = require("../models/appointmentModel");
const emailService = require("./emailService");
const notificationService = require("./notificationService");
const { formatLocation } = require("../utils/calendar");

const CHECK_INTERVAL_MS = 15 * 60 * 1000;
const FIRST_SENDING_HOUR = 9; // jamais de rappel en pleine nuit

// Date et heure à Paris, quel que soit le fuseau du serveur (un conteneur
// Docker tourne en UTC).
const getParisTime = (now) => {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", {
      timeZone: "Europe/Paris",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(now)
      .map(({ type, value }) => [type, value]),
  );

  return { date: `${parts.year}-${parts.month}-${parts.day}`, hour: Number(parts.hour) };
};

const addOneDay = (dateStr) => {
  const date = new Date(`${dateStr}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + 1);
  return date.toISOString().slice(0, 10);
};

const sendDueReminders = async (now = new Date()) => {
  const { date, hour } = getParisTime(now);

  if (hour < FIRST_SENDING_HOUR) return 0;

  const appointments = await appointmentModel.getDueReminders(addOneDay(date));
  let sent = 0;

  for (const appointment of appointments) {
    if (!(await appointmentModel.claimReminder(appointment.id))) continue;

    await notificationService.notifyAppointmentReminder({
      patientUserId: appointment.patient_user_id,
      appointmentId: appointment.id,
      doctorName: appointment.doctor_name,
      scheduledOn: appointment.scheduled_on,
      startTime: appointment.start_time,
    });

    if (process.env.REMINDER_EMAILS_ENABLED === "true") {
      try {
        await emailService.sendAppointmentReminderEmail({
          to: appointment.patient_email,
          firstname: appointment.patient_firstname,
          doctorName: appointment.doctor_name,
          when: notificationService.formatWhen(appointment.scheduled_on, appointment.start_time),
          location: formatLocation(appointment),
        });
      } catch (error) {
        console.error("Échec de l'envoi d'un e-mail de rappel :", error.message);
      }
    }

    sent += 1;
  }

  return sent;
};

// Appelée une seule fois au démarrage (server.js), jamais par les tests
// qui n'importent que app.js. Une panne n'arrête pas le serveur.
const startReminderScheduler = () => {
  const run = () =>
    sendDueReminders().catch((error) =>
      console.error("Échec de l'envoi des rappels :", error.message),
    );

  run();
  setInterval(run, CHECK_INTERVAL_MS).unref();
};

module.exports = { sendDueReminders, startReminderScheduler };
