// backend/models/favoriteModel.js
// Toutes les requêtes SQL touchant à la table favoris.

const { pool } = require("../config/database");

// S'appuie sur la vue publique : un médecin dévalidé ou suspendu disparaît
// de la liste affichée, mais réapparaît s'il est de nouveau validé.
const getByPatientId = async (patientId) => {
  const [rows] = await pool.query(
    `SELECT v.*
     FROM favoris f
     JOIN v_medecins_public v ON v.doctor_id = f.medecin_id
     WHERE f.patient_id = ?
     ORDER BY f.date_creation DESC, v.full_name`,
    [patientId],
  );

  return rows;
};

// INSERT IGNORE : ajouter deux fois le même favori n'est pas une erreur.
const add = async (patientId, doctorId) => {
  await pool.query(
    "INSERT IGNORE INTO favoris (patient_id, medecin_id) VALUES (?, ?)",
    [patientId, doctorId],
  );
};

const remove = async (patientId, doctorId) => {
  await pool.query("DELETE FROM favoris WHERE patient_id = ? AND medecin_id = ?", [
    patientId,
    doctorId,
  ]);
};

const removeAllByUserId = async (userId) => {
  await pool.query(
    `DELETE f FROM favoris f
     JOIN patients p ON p.id = f.patient_id
     WHERE p.utilisateur_id = ?`,
    [userId],
  );
};

module.exports = { getByPatientId, add, remove, removeAllByUserId };
