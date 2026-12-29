// backend/services/favoriteService.js

const doctorModel = require("../models/doctorModel");
const favoriteModel = require("../models/favoriteModel");
const patientModel = require("../models/patientModel");

const makeError = (message, statusCode) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const getPatientId = async (userId) => {
  const patient = await patientModel.findByUserId(userId);

  if (!patient) {
    throw makeError("Fiche patient introuvable.", 404);
  }

  return patient.id;
};

const listFavorites = async (userId) =>
  favoriteModel.getByPatientId(await getPatientId(userId));

const addFavorite = async (userId, doctorId) => {
  const patientId = await getPatientId(userId);

  if (!(await doctorModel.getPublicById(doctorId))) {
    throw makeError("Médecin introuvable ou non disponible.", 404);
  }

  await favoriteModel.add(patientId, doctorId);
};

const removeFavorite = async (userId, doctorId) =>
  favoriteModel.remove(await getPatientId(userId), doctorId);

module.exports = { listFavorites, addFavorite, removeFavorite };
