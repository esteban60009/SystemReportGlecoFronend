// Constantes del sistema

export const STATUS_OPTIONS = [
  { value: "pendiente", label: "Pendiente", icon: "⏳" },
  { value: "en_espera_pieza", label: "Espera Pieza", icon: "🔧" },
  { value: "en_ruta", label: "En Ruta", icon: "🚗" },
  { value: "en_sitio", label: "En Sitio", icon: "📍" },
  { value: "en_espera_firma", label: "Espera Firma", icon: "✍️" },
  { value: "cerrado", label: "Cerrado", icon: "✅" },
];

export const STATUS_COLORS = {
  pendiente: "#f97316",
  en_espera_pieza: "#8b5cf6",
  en_ruta: "#fbbf24",
  en_sitio: "#22c55e",
  en_espera_firma: "#ec4899",
  cerrado: "#6b7280",
};

export const STATUS_BG_COLORS = {
  pendiente: "#fed7aa",
  en_espera_pieza: "#e0e7ff",
  en_ruta: "#fef3c7",
  en_sitio: "#dcfce7",
  en_espera_firma: "#fce7f3",
  cerrado: "#f3f4f6",
};

export const STATUS_TEXT_COLORS = {
  pendiente: "#92400e",
  en_espera_pieza: "#3730a3",
  en_ruta: "#92400e",
  en_sitio: "#166534",
  en_espera_firma: "#9d174d",
  cerrado: "#374151",
};

export const EQUIPMENT_TYPES = [
  { value: "general", label: "General" },
  { value: "clima", label: "Climatización" },
  { value: "electrico", label: "Eléctrico" },
  { value: "cctv", label: "CCTV" },
  { value: "red", label: "Red / Datos" },
  { value: "laboratorio", label: "Laboratorio" },
  { value: "quirurgico", label: "Quirúrgico" },
  { value: "diagnostico", label: "Diagnóstico" },
];

export const REPORT_TYPES = [
  { value: "instalacion", label: "ENCUESTA DE SATISFACCION INSTALACION" },
  { value: "mantenimiento", label: "ENCUESTA DE SATISFACCION DESINSTALACION" },
  { value: "reparacion", label: "Reparación" },
  { value: "calibracion", label: "Calibración" },
  { value: "verificacion", label: "Verificación" },
  { value: "capacitacion", label: "Capacitación" },
  { value: "auditoria", label: "Auditoría" },
];

// Opciones de filtro para usuarios
export const USER_ROLES = [
  { value: "ingeniero", label: "Ingeniero de Servicio" },
  { value: "supervisor", label: "Supervisor" },
  { value: "admin", label: "Administrador" },
  { value: "tecnico", label: "Técnico" },
];

// Opciones de ordenamiento
export const SORT_OPTIONS = [
  { value: "fecha_desc", label: "Más recientes primero" },
  { value: "fecha_asc", label: "Más antiguos primero" },
  { value: "nombre_asc", label: "Nombre (A → Z)" },
  { value: "nombre_desc", label: "Nombre (Z → A)" },
  { value: "estatus", label: "Por estatus" },
  { value: "usuario", label: "Por usuario" },
];

// Configuración de GPS
export const GPS_CONFIG = {
  enableHighAccuracy: true,
  timeout: 15000,
  maximumAge: 0,
  distanceFilter: 10, // metros
  watchOptions: {
    enableHighAccuracy: true,
    timeout: 20000,
    maximumAge: 10000,
    distanceFilter: 15
  },
  
  // Permisos móviles
  mobilePermissions: {
    ios: {
      instructions: 'Para habilitar ubicación en iOS:\n1. Ajustes > Safari > Ubicación > Permitir\n2. O en Chrome: Ajustes > Chrome > Ubicación',
      userAgent: /iPad|iPhone|iPod/
    },
    android: {
      instructions: 'Para habilitar ubicación en Android:\n1. Configuración > Ubicación > Activar\n2. Configuración > Apps > Tu navegador > Permisos > Ubicación',
      userAgent: /Android/
    }
  }
};

// Configuración de mapa
export const MAP_CONFIG = {
  defaultZoom: 15,
  maxZoom: 19,
  minZoom: 10,
  tileUrl: "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
  attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
  arrivalRadius: 100, // metros
  defaultCenter: {
    lat: 19.4326, // Ciudad de México
    lng: -99.1332
  },
  markerIcons: {
    current: {
      iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-green.png',
      shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png'
    },
    destination: {
      iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png',
      shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png'
    }
  }
};

// Función para calcular distancia usando fórmula Haversine
export const haversineDistanceMeters = (lat1, lon1, lat2, lon2) => {
  if (
    lat1 == null ||
    lon1 == null ||
    lat2 == null ||
    lon2 == null ||
    typeof lat1 !== 'number' ||
    typeof lon1 !== 'number' ||
    typeof lat2 !== 'number' ||
    typeof lon2 !== 'number' ||
    lat1 < -90 || lat1 > 90 ||
    lat2 < -90 || lat2 > 90 ||
    lon1 < -180 || lon1 > 180 ||
    lon2 < -180 || lon2 > 180
  ) {
    console.warn("Coordenadas inválidas para cálculo de distancia");
    return Infinity;
  }

  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371e3; // Radio de la Tierra en metros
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

// Valores por defecto para reportes
export const DEFAULT_REPORT = {
  id: '',
  nombre: '',
  institucion: '',
  ubicacionUnidad: '',
  usuario: '',
  usuarioInfo: {
    username: '',
    role: '',
    userId: ''
  },
  fechaRegistro: new Date().toISOString(),
  tipoReporte: 'instalacion',
  estatus: 'pendiente',
  tipoEquipo: 'general',
  requiereGps: true,
  latDestino: null,
  lngDestino: null,
  radioDestino: 100,
  etapaActual: 'inicial',
  ubicacionInicio: null,
  fechaEnRuta: null,
  fechaEnSitio: null,
  fechaEsperaFirma: null,
  fechaCompletado: null,
  tiempoTotalServicio: null,
  piezaInfo: null,
  anexos: [],
  firmas: {
    ingeniero: null,
    encargado: null,
    cliente: null
  },
  notas: '',
  prioridad: 'normal', // baja, normal, alta, urgente
  costoEstimado: 0,
  materialesUsados: []
};

// Validación de coordenadas
export const isValidCoordinates = (lat, lng) => {
  if (lat === null || lng === null) return false;
  if (typeof lat !== 'number' || typeof lng !== 'number') return false;
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return false;
  return true;
};

// Formato de fecha para inputs
export const formatDateForInput = (date) => {
  if (!date) return '';
  try {
    const d = new Date(date);
    if (isNaN(d.getTime())) return '';
    return d.toISOString().split('T')[0];
  } catch {
    return '';
  }
};

// Tiempos de actualización
export const UPDATE_INTERVALS = {
  gpsPosition: 30000, // 30 segundos
  distanceCalculation: 60000, // 1 minuto
  mapRefresh: 15000, // 15 segundos
  locationHistory: 60000, // 1 minuto
  sessionRefresh: 300000 // 5 minutos
};

// Constantes de seguridad
export const SECURITY = {
  maxInputLength: 200,
  maxUsernameLength: 50,
  maxPasswordLength: 50,
  sessionTimeout: 3600000, // 1 hora en milisegundos
  allowedFileTypes: ['.pdf', '.jpg', '.jpeg', '.png', '.doc', '.docx', '.xls', '.xlsx'],
  maxFileSize: 10 * 1024 * 1024, // 10MB
  sanitizeRegex: /[<>]/g,
  allowedRoles: ['ingeniero', 'supervisor', 'admin', 'tecnico']
};

// Constantes de API
export const GOOGLE_PLACES_CONFIG = {
  autocompleteTypes: ['establishment'],
  autocompleteFields: ['place_id', 'geometry', 'name', 'formatted_address', 'address_components'],
  placeDetailsFields: ['place_id', 'geometry', 'name', 'formatted_address', 'address_components', 'formatted_phone_number', 'website', 'rating', 'user_ratings_total'],
  countries: ['mx'],
  language: 'es',
  locationBias: {
    center: { lat: 32.6633, lng: -115.4678 }, // Mexicali por defecto
    radius: 50000 // 50km
  }
};

export const MAP_STYLES = {
  light: [
    {
      "elementType": "geometry",
      "stylers": [{ "color": "#f5f5f5" }]
    },
    {
      "elementType": "labels.icon",
      "stylers": [{ "visibility": "off" }]
    },
    {
      "elementType": "labels.text.fill",
      "stylers": [{ "color": "#616161" }]
    },
    {
      "elementType": "labels.text.stroke",
      "stylers": [{ "color": "#f5f5f5" }]
    },
    {
      "featureType": "administrative.land_parcel",
      "elementType": "labels.text.fill",
      "stylers": [{ "color": "#bdbdbd" }]
    },
    {
      "featureType": "poi",
      "elementType": "geometry",
      "stylers": [{ "color": "#eeeeee" }]
    },
    {
      "featureType": "poi",
      "elementType": "labels.text.fill",
      "stylers": [{ "color": "#757575" }]
    },
    {
      "featureType": "poi.park",
      "elementType": "geometry",
      "stylers": [{ "color": "#e5e5e5" }]
    },
    {
      "featureType": "poi.park",
      "elementType": "labels.text.fill",
      "stylers": [{ "color": "#9e9e9e" }]
    },
    {
      "featureType": "road",
      "elementType": "geometry",
      "stylers": [{ "color": "#ffffff" }]
    },
    {
      "featureType": "road.arterial",
      "elementType": "labels.text.fill",
      "stylers": [{ "color": "#757575" }]
    },
    {
      "featureType": "road.highway",
      "elementType": "geometry",
      "stylers": [{ "color": "#dadada" }]
    },
    {
      "featureType": "road.highway",
      "elementType": "labels.text.fill",
      "stylers": [{ "color": "#616161" }]
    },
    {
      "featureType": "road.local",
      "elementType": "labels.text.fill",
      "stylers": [{ "color": "#9e9e9e" }]
    },
    {
      "featureType": "transit.line",
      "elementType": "geometry",
      "stylers": [{ "color": "#e5e5e5" }]
    },
    {
      "featureType": "transit.station",
      "elementType": "geometry",
      "stylers": [{ "color": "#eeeeee" }]
    },
    {
      "featureType": "water",
      "elementType": "geometry",
      "stylers": [{ "color": "#c9c9c9" }]
    },
    {
      "featureType": "water",
      "elementType": "labels.text.fill",
      "stylers": [{ "color": "#9e9e9e" }]
    }
  ],
  dark: [
    {
      "elementType": "geometry",
      "stylers": [{ "color": "#242f3e" }]
    },
    {
      "elementType": "labels.text.fill",
      "stylers": [{ "color": "#746855" }]
    },
    {
      "elementType": "labels.text.stroke",
      "stylers": [{ "color": "#242f3e" }]
    },
    {
      "featureType": "administrative.locality",
      "elementType": "labels.text.fill",
      "stylers": [{ "color": "#d59563" }]
    },
    {
      "featureType": "poi",
      "elementType": "labels.text.fill",
      "stylers": [{ "color": "#d59563" }]
    },
    {
      "featureType": "poi.park",
      "elementType": "geometry",
      "stylers": [{ "color": "#263c3f" }]
    },
    {
      "featureType": "poi.park",
      "elementType": "labels.text.fill",
      "stylers": [{ "color": "#6b9a76" }]
    },
    {
      "featureType": "road",
      "elementType": "geometry",
      "stylers": [{ "color": "#38414e" }]
    },
    {
      "featureType": "road",
      "elementType": "geometry.stroke",
      "stylers": [{ "color": "#212a37" }]
    },
    {
      "featureType": "road",
      "elementType": "labels.text.fill",
      "stylers": [{ "color": "#9ca5b3" }]
    },
    {
      "featureType": "road.highway",
      "elementType": "geometry",
      "stylers": [{ "color": "#746855" }]
    },
    {
      "featureType": "road.highway",
      "elementType": "geometry.stroke",
      "stylers": [{ "color": "#1f2835" }]
    },
    {
      "featureType": "road.highway",
      "elementType": "labels.text.fill",
      "stylers": [{ "color": "#f3d19c" }]
    },
    {
      "featureType": "transit",
      "elementType": "geometry",
      "stylers": [{ "color": "#2f3948" }]
    },
    {
      "featureType": "transit.station",
      "elementType": "labels.text.fill",
      "stylers": [{ "color": "#d59563" }]
    },
    {
      "featureType": "water",
      "elementType": "geometry",
      "stylers": [{ "color": "#17263c" }]
    },
    {
      "featureType": "water",
      "elementType": "labels.text.fill",
      "stylers": [{ "color": "#515c6d" }]
    },
    {
      "featureType": "water",
      "elementType": "labels.text.stroke",
      "stylers": [{ "color": "#17263c" }]
    }
  ]
};