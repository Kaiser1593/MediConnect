// src/hooks/useAdminList.js
// Chargement paginé commun aux listes de l'administration.

import { useEffect, useState } from "react";

import api from "../services/api";

function useAdminList(url, key, { limit = 10, filters = {}, errorMessage }) {
  const [rows, setRows] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, total: 0, totalPages: 1 });
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  // Comparé par valeur : l'appelant peut passer un nouvel objet à chaque rendu.
  const serializedFilters = JSON.stringify(filters);

  useEffect(() => {
    let isCurrent = true;

    const load = async () => {
      setIsLoading(true);
      setError("");

      try {
        const response = await api.get(url, {
          params: { page, limit, ...JSON.parse(serializedFilters) },
        });
        if (!isCurrent) return;
        setRows(response.data[key]);
        setPagination(response.data.pagination);
      } catch {
        if (isCurrent) setError(errorMessage);
      } finally {
        if (isCurrent) setIsLoading(false);
      }
    };

    load();

    return () => {
      isCurrent = false;
    };
  }, [url, key, limit, page, serializedFilters, errorMessage]);

  const removeRow = (predicate) => {
    setRows((previous) => previous.filter((row) => !predicate(row)));
    setPagination((previous) => ({ ...previous, total: previous.total - 1 }));
  };

  const updateRow = (id, changes) =>
    setRows((previous) => previous.map((row) => (row.id === id ? { ...row, ...changes } : row)));

  return {
    rows,
    updateRow,
    removeRow,
    total: pagination.total,
    totalPages: pagination.totalPages,
    page,
    setPage,
    isLoading,
    error,
    setError,
  };
}

export default useAdminList;
