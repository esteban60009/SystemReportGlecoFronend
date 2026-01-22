
import { useMemo, useState, useCallback } from 'react';

function useReportsManagement(initialReports = []) {
  const [reports, setReports] = useState(initialReports);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedUserFilter, setSelectedUserFilter] = useState("todos");
  const [sortBy, setSortBy] = useState("fecha_desc");
  const [expandedId, setExpandedId] = useState(null);

  const distinctUsers = useMemo(() => {
    const users = new Set(reports.map((r) => r.usuario));
    return Array.from(users);
  }, [reports]);

  const filteredAndSortedReports = useMemo(() => {
    let result = [...reports];

    if (searchTerm.trim()) {
      const term = searchTerm.trim().toLowerCase();
      result = result.filter((r) =>
        r.nombre.toLowerCase().includes(term) ||
        (r.institucion && r.institucion.toLowerCase().includes(term)) ||
        (r.ubicacionUnidad && r.ubicacionUnidad.toLowerCase().includes(term))
      );
    }

    if (selectedUserFilter !== "todos") {
      result = result.filter((r) => r.usuario === selectedUserFilter);
    }

    result.sort((a, b) => {
      if (sortBy === "fecha_desc") {
        return new Date(b.fechaRegistro).getTime() - new Date(a.fechaRegistro).getTime();
      }
      if (sortBy === "fecha_asc") {
        return new Date(a.fechaRegistro).getTime() - new Date(b.fechaRegistro).getTime();
      }
      if (sortBy === "nombre_asc") {
        return a.nombre.localeCompare(b.nombre);
      }
      if (sortBy === "nombre_desc") {
        return b.nombre.localeCompare(a.nombre);
      }
      return 0;
    });

    return result;
  }, [reports, searchTerm, selectedUserFilter, sortBy]);

  const addReport = useCallback((newReport) => {
    setReports(prev => [newReport, ...prev]);
  }, []);

  const updateReport = useCallback((id, changes) => {
    setReports(prev => prev.map((r) => (r.id === id ? { ...r, ...changes } : r)));
  }, []);

  const removeReport = useCallback((id) => {
    setReports(prev => prev.filter(r => r.id !== id));
  }, []);

  const toggleExpand = useCallback((id) => {
    setExpandedId((prev) => (prev === id ? null : id));
  }, []);

  return {
    reports,
    filteredAndSortedReports,
    searchTerm,
    setSearchTerm,
    selectedUserFilter,
    setSelectedUserFilter,
    sortBy,
    setSortBy,
    expandedId,
    toggleExpand,
    distinctUsers,
    addReport,
    updateReport,
    removeReport
  };
}

export default useReportsManagement;