
// Constantes del sistema
export const STATUS_OPTIONS = [
  { value: "pendiente", label: "Pendiente" },
  { value: "en_espera_pieza", label: "En espera de pieza" },
  { value: "en_ruta", label: "En ruta" },
  { value: "en_sitio", label: "En sitio" },
  { value: "en_espera_firma", label: "En espera de firma" },
  { value: "cerrado", label: "Cerrado" },
];

export const STATUS_COLORS = {
  pendiente: "#f97316",
  en_espera_pieza: "#8b5cf6",
  en_ruta: "#fbbf24",
  en_sitio: "#22c55e",
  en_espera_firma: "#ec4899",
  cerrado: "#6b7280",
};

export const EQUIPMENT_TYPES = [
  { value: "general", label: "General" },
  { value: "clima", label: "Climatización" },
  { value: "electrico", label: "Eléctrico" },
  { value: "cctv", label: "CCTV" },
  { value: "red", label: "Red / Datos" },
];

export const REPORT_TYPES = [
  { value: "instalacion", label: "ENCUESTA DE SATISFACCION INSTALACION" },
  { value: "mantenimiento", label: "ENCUESTA DE SATISFACCION DESINSTALACION" },
  { value: "reparacion", label: "Reparación" },
  { value: "calibracion", label: "Calibración" },
  { value: "verificacion", label: "Verificación" },
];

// Función para calcular distancia
export const haversineDistanceMeters = (lat1, lon1, lat2, lon2) => {
  if (
    lat1 == null ||
    lon1 == null ||
    lat2 == null ||
    lon2 == null
  )
    return Infinity;

  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371e3; // metros
  const φ1 = toRad(lat1);
  const φ2 = toRad(lat2);
  const Δφ = toRad(lat2 - lat1);
  const Δλ = toRad(lon2 - lon1);

  const a =
    Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
    Math.cos(φ1) *
      Math.cos(φ2) *
      Math.sin(Δλ / 2) *
      Math.sin(Δλ / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c;
};