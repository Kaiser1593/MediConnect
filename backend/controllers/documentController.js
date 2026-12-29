// backend/controllers/documentController.js

const documentService = require("../services/documentService");

const getMyDocuments = async (req, res, next) => {
  try {
    const documents = await documentService.listMyDocuments(req.user.id);

    return res.status(200).json({ success: true, documents });
  } catch (error) {
    return next(error);
  }
};

const getAppointmentDocuments = async (req, res, next) => {
  try {
    const documents = await documentService.listForAppointment(
      req.user.id,
      req.params.appointmentId,
    );

    return res.status(200).json({ success: true, documents });
  } catch (error) {
    return next(error);
  }
};

const addAppointmentDocument = async (req, res, next) => {
  try {
    const documents = await documentService.addDocument(
      req.user.id,
      req.params.appointmentId,
      { file: req.file, category: req.body.category },
    );

    return res.status(201).json({
      success: true,
      message: "Le document a été transmis au patient.",
      documents,
    });
  } catch (error) {
    return next(error);
  }
};

const downloadDocument = async (req, res, next) => {
  try {
    const { document, content } = await documentService.getDocumentFile(
      req.user.id,
      req.params.id,
    );

    res.attachment(document.name);
    res.setHeader("Content-Type", document.mime_type);
    res.setHeader("Cache-Control", "private, no-store");

    return res.status(200).send(content);
  } catch (error) {
    return next(error);
  }
};

const deleteDocument = async (req, res, next) => {
  try {
    await documentService.removeDocument(req.user.id, req.params.id);

    return res.status(200).json({ success: true, message: "Le document a été supprimé." });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  getMyDocuments,
  getAppointmentDocuments,
  addAppointmentDocument,
  downloadDocument,
  deleteDocument,
};
