// backend/routes/appointmentRoutes.js

const express = require("express");

const {
  createAppointment,
  getMyDashboard,
  listMyAppointments,
  cancelAppointment,
  rescheduleAppointment,
  confirmAppointment,
  completeAppointment,
  downloadCalendar,
} = require("../controllers/appointmentController");
const { protect } = require("../middleware/authMiddleware");
const { authorize } = require("../middleware/roleMiddleware");
const { validateBody } = require("../middleware/validationMiddleware");
const { isValidDate, isValidTime } = require("../utils/validators");

const router = express.Router();

// Le message "requis" reprend exactement celui déjà renvoyé par le
// contrôleur. Les formats de date/heure sont des vérifications nouvelles :
// la date reprend le message déjà utilisé plus loin dans le service (même
// contrôle, fait plus tôt), l'heure n'était auparavant pas validée du tout
// (un horaire mal formé aurait simplement fini en "créneau indisponible").
const createAppointmentSchema = {
  doctorId: {
    required: true,
    requiredMessage: "Le médecin, la date et l'horaire sont obligatoires.",
  },
  scheduledOn: {
    required: true,
    requiredMessage: "Le médecin, la date et l'horaire sont obligatoires.",
    validate: isValidDate,
    invalidMessage: "La date doit être au format AAAA-MM-JJ.",
  },
  startTime: {
    required: true,
    requiredMessage: "Le médecin, la date et l'horaire sont obligatoires.",
    validate: isValidTime,
    invalidMessage: "L'horaire doit être au format HH:MM.",
  },
};

// Seul un patient réserve un rendez-vous pour lui-même.
router.post(
  "/",
  protect,
  authorize("patient"),
  validateBody(createAppointmentSchema),
  createAppointment,
);

router.get("/", protect, authorize("patient", "doctor"), listMyAppointments);
router.get("/me", protect, authorize("patient", "doctor"), getMyDashboard);

router.get(
  "/:id/calendar",
  protect,
  authorize("patient", "doctor"),
  downloadCalendar,
);

// Le dossier documente ces trois routes en PUT (§3.5) ; PATCH est le verbe
// sémantiquement correct pour une mise à jour partielle, on déclare donc
// les deux sur le même handler pour rester compatible avec le dossier.
router
  .route("/:id/cancel")
  .put(protect, authorize("patient", "doctor"), cancelAppointment)
  .patch(protect, authorize("patient", "doctor"), cancelAppointment);

// Alias de confirmation/annulation réservés au médecin, sous les noms
// utilisés par le dossier : "accept" (= confirmer) et "refuse" (= annuler
// une demande en attente). Même logique métier que /confirm et /cancel,
// pas de duplication de code.
router
  .route("/:id/accept")
  .put(protect, authorize("doctor"), confirmAppointment)
  .patch(protect, authorize("doctor"), confirmAppointment);

router
  .route("/:id/refuse")
  .put(protect, authorize("doctor"), cancelAppointment)
  .patch(protect, authorize("doctor"), cancelAppointment);

// Réservée au patient, comme la réservation initiale : annule puis
// recrée le rendez-vous au nouveau créneau (voir appointmentService).
router.patch(
  "/:id/reschedule",
  protect,
  authorize("patient"),
  validateBody({
    scheduledOn: {
      required: true,
      requiredMessage: "La date et l'horaire sont obligatoires.",
      validate: isValidDate,
      invalidMessage: "La date doit être au format AAAA-MM-JJ.",
    },
    startTime: {
      required: true,
      requiredMessage: "La date et l'horaire sont obligatoires.",
      validate: isValidTime,
      invalidMessage: "L'horaire doit être au format HH:MM.",
    },
  }),
  rescheduleAppointment,
);

// Confirmation et clôture sont des actions réservées au médecin.
router.patch("/:id/confirm", protect, authorize("doctor"), confirmAppointment);
router.patch(
  "/:id/complete",
  protect,
  authorize("doctor"),
  completeAppointment,
);

module.exports = router;
