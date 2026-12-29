// src/hooks/useFavorites.js
// Favoris du patient connecté. L'affichage change immédiatement, puis
// revient en arrière si le serveur refuse.

import { useCallback, useEffect, useState } from "react";

import api from "../services/api";

function useFavorites() {
  const [favorites, setFavorites] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .get("/favorites")
      .then((response) => setFavorites(response.data.doctors))
      .catch(() => setError("Impossible de charger vos favoris."))
      .finally(() => setIsLoading(false));
  }, []);

  const isFavorite = (doctorId) => favorites.some((item) => item.doctor_id === doctorId);

  const toggle = useCallback(async (doctor, wasFavorite) => {
    const add = (list) => [doctor, ...list.filter((item) => item.doctor_id !== doctor.doctor_id)];
    const remove = (list) => list.filter((item) => item.doctor_id !== doctor.doctor_id);

    setError("");
    setFavorites(wasFavorite ? remove : add);

    try {
      await api[wasFavorite ? "delete" : "put"](`/favorites/${doctor.doctor_id}`);
    } catch {
      setFavorites(wasFavorite ? add : remove);
      setError("Vos favoris n’ont pas pu être mis à jour. Réessayez.");
    }
  }, []);

  return { favorites, isFavorite, toggle, isLoading, error };
}

export default useFavorites;
