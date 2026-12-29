// backend/middleware/documentUploadMiddleware.js
// Réception d'un document médical. Gardé en mémoire (5 Mo maximum) : rien
// n'est écrit sur le disque avant que documentService ait vérifié les
// droits et le format réel du fichier.

const multer = require("multer");

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 Mo

const singleDocumentUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_SIZE_BYTES, files: 1 },
}).single("document");

const uploadDocument = (req, res, next) => {
  singleDocumentUpload(req, res, (error) => {
    if (error) {
      error.statusCode = 400;

      if (error.code === "LIMIT_FILE_SIZE") {
        error.message = "Le document dépasse la taille maximale autorisée (5 Mo).";
      }

      return next(error);
    }

    // multer lit le nom de fichier en latin1 : sans cette conversion,
    // "résultats.pdf" deviendrait "rÃ©sultats.pdf".
    if (req.file) {
      req.file.originalname = Buffer.from(req.file.originalname, "latin1").toString("utf8");
    }

    return next();
  });
};

module.exports = { uploadDocument };
