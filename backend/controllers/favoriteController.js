// backend/controllers/favoriteController.js

const favoriteService = require("../services/favoriteService");

const getMyFavorites = async (req, res, next) => {
  try {
    const doctors = await favoriteService.listFavorites(req.user.id);

    return res.status(200).json({ success: true, doctors });
  } catch (error) {
    return next(error);
  }
};

const addFavorite = async (req, res, next) => {
  try {
    await favoriteService.addFavorite(req.user.id, req.params.doctorId);

    return res.status(200).json({ success: true, message: "Médecin ajouté à vos favoris." });
  } catch (error) {
    return next(error);
  }
};

const removeFavorite = async (req, res, next) => {
  try {
    await favoriteService.removeFavorite(req.user.id, req.params.doctorId);

    return res.status(200).json({ success: true, message: "Médecin retiré de vos favoris." });
  } catch (error) {
    return next(error);
  }
};

module.exports = { getMyFavorites, addFavorite, removeFavorite };
