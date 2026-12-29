// backend/routes/documentRoutes.js

const express = require("express");

const {
  getMyDocuments,
  getAppointmentDocuments,
  addAppointmentDocument,
  downloadDocument,
  deleteDocument,
} = require("../controllers/documentController");
const { protect } = require("../middleware/authMiddleware");
const { authorize } = require("../middleware/roleMiddleware");
const { uploadDocument } = require("../middleware/documentUploadMiddleware");

const router = express.Router();

router.use(protect);

router.get("/", authorize("patient"), getMyDocuments);
router
  .route("/appointment/:appointmentId")
  .get(authorize("patient", "doctor"), getAppointmentDocuments)
  .post(authorize("doctor"), uploadDocument, addAppointmentDocument);
router.get("/:id/file", authorize("patient", "doctor"), downloadDocument);
router.delete("/:id", authorize("doctor"), deleteDocument);

module.exports = router;
