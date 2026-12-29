// backend/routes/favoriteRoutes.js

const express = require("express");

const {
  getMyFavorites,
  addFavorite,
  removeFavorite,
} = require("../controllers/favoriteController");
const { protect } = require("../middleware/authMiddleware");
const { authorize } = require("../middleware/roleMiddleware");

const router = express.Router();

router.use(protect, authorize("patient"));

router.get("/", getMyFavorites);
// PUT : idempotent, ajouter deux fois le même favori revient au même.
router.put("/:doctorId", addFavorite);
router.delete("/:doctorId", removeFavorite);

module.exports = router;
