// backend/services/documentService.js
// Documents remis par un médecin après une consultation. Règle unique :
// seuls le patient et le médecin du rendez-vous y ont accès. Un
// administrateur n'y a pas accès, ce sont des données de santé.

const documentModel = require("../models/documentModel");
const appointmentModel = require("../models/appointmentModel");
const patientModel = require("../models/patientModel");
const notificationService = require("./notificationService");
const storage = require("../utils/documentStorage");
const { DOCUMENT_CATEGORY_TO_DB } = require("../utils/enumMapping");

const makeError = (message, statusCode) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const getOwnedAppointment = async (userId, appointmentId) => {
  const appointment = await appointmentModel.getCalendarDetails(appointmentId);

  if (!appointment) {
    throw makeError("Rendez-vous introuvable.", 404);
  }

  if (appointment.doctor_user_id !== userId && appointment.patient_user_id !== userId) {
    throw makeError("Ce rendez-vous ne vous appartient pas.", 403);
  }

  return appointment;
};

const listMyDocuments = async (userId) => {
  const patient = await patientModel.findByUserId(userId);

  if (!patient) {
    throw makeError("Fiche patient introuvable.", 404);
  }

  return documentModel.getByPatientId(patient.id);
};

const listForAppointment = async (userId, appointmentId) => {
  await getOwnedAppointment(userId, appointmentId);
  return documentModel.getByAppointmentId(appointmentId);
};

const addDocument = async (userId, appointmentId, { file, category }) => {
  if (!file) {
    throw makeError("Aucun fichier n'a été envoyé.", 400);
  }

  if (!Object.hasOwn(DOCUMENT_CATEGORY_TO_DB, category || "")) {
    throw makeError("Le type de document est invalide.", 400);
  }

  const appointment = await getOwnedAppointment(userId, appointmentId);

  if (appointment.doctor_user_id !== userId) {
    throw makeError("Ce rendez-vous ne vous appartient pas.", 403);
  }

  // Un rendez-vous terminé ne peut plus être annulé puis réattribué à un
  // autre patient (voir appointmentModel.reactivate) : le document reste
  // donc toujours rattaché à la bonne personne.
  if (appointment.status !== "completed") {
    throw makeError("Un document ne peut être ajouté qu'à une consultation terminée.", 400);
  }

  const fileType = storage.detectFileType(file.buffer);

  if (!fileType) {
    throw makeError("Format non pris en charge (PDF, JPEG ou PNG uniquement).", 400);
  }

  const storedName = await storage.saveFile(file.buffer, fileType.extension);

  try {
    await documentModel.create({
      appointmentId,
      category,
      originalName: file.originalname.slice(-255),
      storedName,
      mimeType: fileType.mimeType,
      size: file.size,
    });
  } catch (error) {
    await storage.deleteFile(storedName);
    throw error;
  }

  notificationService.notifyDocumentAvailable({
    patientUserId: appointment.patient_user_id,
    appointmentId: appointment.id,
    doctorName: appointment.doctor_name,
  });

  return documentModel.getByAppointmentId(appointmentId);
};

const getDocumentFile = async (userId, documentId) => {
  const document = await documentModel.findWithParticipants(documentId);

  // Même réponse pour un document inexistant ou appartenant à quelqu'un
  // d'autre : on ne révèle pas quels identifiants existent.
  if (
    !document ||
    (document.patient_user_id !== userId && document.doctor_user_id !== userId)
  ) {
    throw makeError("Document introuvable.", 404);
  }

  try {
    return { document, content: await storage.readFile(document.stored_name) };
  } catch (error) {
    if (error.code === "ENOENT") {
      throw makeError("Le fichier de ce document n'est plus disponible.", 404);
    }
    throw error;
  }
};

const removeDocument = async (userId, documentId) => {
  const document = await documentModel.findWithParticipants(documentId);

  if (!document || document.doctor_user_id !== userId) {
    throw makeError("Document introuvable.", 404);
  }

  await documentModel.remove(documentId);
  await storage.deleteFile(document.stored_name);
};

module.exports = {
  listMyDocuments,
  listForAppointment,
  addDocument,
  getDocumentFile,
  removeDocument,
};
