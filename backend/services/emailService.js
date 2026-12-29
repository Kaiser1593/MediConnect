// backend/services/emailService.js
// Envoi des e-mails transactionnels (mot de passe, rappels de rendez-vous)
// via SMTP. Le transporteur est créé une seule fois et réutilisé.

const nodemailer = require("nodemailer");

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || "smtp.gmail.com",
  port: Number(process.env.SMTP_PORT) || 587,
  secure: Number(process.env.SMTP_PORT) === 465,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASSWORD,
  },
});

// Un prénom est saisi librement à l'inscription : sans échappement, il
// pourrait injecter du HTML dans l'e-mail.
const escapeHtml = (value) =>
  String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const sendPasswordResetEmail = async ({ to, firstname, resetUrl }) => {
  await transporter.sendMail({
    from: process.env.SMTP_FROM || process.env.SMTP_USER,
    to,
    subject: "Réinitialisation de votre mot de passe MediConnect",
    text:
      `Bonjour ${firstname},\n\n` +
      `Vous avez demandé la réinitialisation de votre mot de passe MediConnect.\n` +
      `Cliquez sur le lien suivant pour en choisir un nouveau (valable 1 heure) :\n${resetUrl}\n\n` +
      `Si vous n'êtes pas à l'origine de cette demande, ignorez simplement ce message.`,
    html:
      `<p>Bonjour ${escapeHtml(firstname)},</p>` +
      `<p>Vous avez demandé la réinitialisation de votre mot de passe MediConnect.</p>` +
      `<p><a href="${resetUrl}">Cliquez ici pour choisir un nouveau mot de passe</a> (lien valable 1 heure).</p>` +
      `<p>Si vous n'êtes pas à l'origine de cette demande, ignorez simplement ce message.</p>`,
  });
};

// Volontairement sans motif de consultation : un e-mail n'est pas un canal
// sûr pour une information de santé.
const sendAppointmentReminderEmail = async ({ to, firstname, doctorName, when, location }) => {
  const appointmentsUrl = `${process.env.FRONTEND_URL}/patient/rendez-vous`;

  await transporter.sendMail({
    from: process.env.SMTP_FROM || process.env.SMTP_USER,
    to,
    subject: "Rappel : votre rendez-vous de demain",
    text:
      `Bonjour ${firstname},\n\n` +
      `Vous avez rendez-vous avec ${doctorName} ${when}.\n` +
      (location ? `Adresse : ${location}\n` : "") +
      `\nUn empêchement ? Déplacez ou annulez votre rendez-vous :\n${appointmentsUrl}`,
    html:
      `<p>Bonjour ${escapeHtml(firstname)},</p>` +
      `<p>Vous avez rendez-vous avec <strong>${escapeHtml(doctorName)}</strong> ${escapeHtml(when)}.</p>` +
      (location ? `<p>Adresse : ${escapeHtml(location)}</p>` : "") +
      `<p>Un empêchement ? <a href="${appointmentsUrl}">Déplacez ou annulez votre rendez-vous</a>.</p>`,
  });
};

module.exports = { sendPasswordResetEmail, sendAppointmentReminderEmail };
