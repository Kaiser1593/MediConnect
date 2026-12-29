// backend/models/documentModel.js
// Toutes les requêtes SQL touchant à la table documents.

const { pool } = require("../config/database");
const {
  DOCUMENT_CATEGORY_TO_DB,
  DOCUMENT_CATEGORY_FROM_DB,
} = require("../utils/enumMapping");

const translate = ({ categorie, ...rest }) => ({
  ...rest,
  category: DOCUMENT_CATEGORY_FROM_DB[categorie],
});

const create = async ({ appointmentId, category, originalName, storedName, mimeType, size }) => {
  const [result] = await pool.query(
    `INSERT INTO documents
       (rendez_vous_id, categorie, nom_original, nom_fichier, type_mime, taille_octets)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [appointmentId, DOCUMENT_CATEGORY_TO_DB[category], originalName, storedName, mimeType, size],
  );

  return result.insertId;
};

// nom_fichier n'est volontairement jamais renvoyé par les listes : c'est
// un détail de stockage interne.
const LIST_COLUMNS = `
  d.id, d.rendez_vous_id AS appointment_id, d.categorie,
  d.nom_original AS name, d.type_mime AS mime_type, d.taille_octets AS size,
  d.date_creation AS created_at`;

const getByAppointmentId = async (appointmentId) => {
  const [rows] = await pool.query(
    `SELECT ${LIST_COLUMNS} FROM documents d
     WHERE d.rendez_vous_id = ?
     ORDER BY d.date_creation DESC, d.id DESC`,
    [appointmentId],
  );

  return rows.map(translate);
};

const getByPatientId = async (patientId) => {
  const [rows] = await pool.query(
    `SELECT ${LIST_COLUMNS}, a.date_rdv AS scheduled_on,
            CONCAT('Dr ', u.prenom, ' ', u.nom) AS doctor_name,
            s.nom AS specialty
     FROM documents d
     JOIN rendez_vous a ON a.id = d.rendez_vous_id
     JOIN medecins m ON m.id = a.medecin_id
     JOIN utilisateurs u ON u.id = m.utilisateur_id
     LEFT JOIN specialites s ON s.id = m.specialite_id
     WHERE a.patient_id = ?
     ORDER BY d.date_creation DESC, d.id DESC`,
    [patientId],
  );

  return rows.map(translate);
};

// Document et identifiants des deux comptes autorisés à y accéder.
const findWithParticipants = async (id) => {
  const [rows] = await pool.query(
    `SELECT ${LIST_COLUMNS}, d.nom_fichier AS stored_name,
            p.utilisateur_id AS patient_user_id,
            m.utilisateur_id AS doctor_user_id
     FROM documents d
     JOIN rendez_vous a ON a.id = d.rendez_vous_id
     JOIN patients p ON p.id = a.patient_id
     JOIN medecins m ON m.id = a.medecin_id
     WHERE d.id = ?
     LIMIT 1`,
    [id],
  );

  return rows[0] ? translate(rows[0]) : null;
};

const remove = async (id) => {
  await pool.query("DELETE FROM documents WHERE id = ?", [id]);
};

// Fichiers qui disparaîtront en cascade avec un compte supprimé, pour
// pouvoir les effacer aussi du disque.
const getStoredNamesByUserId = async (userId) => {
  const [rows] = await pool.query(
    `SELECT d.nom_fichier AS stored_name
     FROM documents d
     JOIN rendez_vous a ON a.id = d.rendez_vous_id
     JOIN patients p ON p.id = a.patient_id
     JOIN medecins m ON m.id = a.medecin_id
     WHERE p.utilisateur_id = ? OR m.utilisateur_id = ?`,
    [userId, userId],
  );

  return rows.map((row) => row.stored_name);
};

module.exports = {
  create,
  getByAppointmentId,
  getByPatientId,
  findWithParticipants,
  remove,
  getStoredNamesByUserId,
};
