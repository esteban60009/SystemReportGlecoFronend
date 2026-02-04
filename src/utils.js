// utils.js - VERSIÓN CORREGIDA CON SOLO GOOGLE MAPS
import { googleMapsService } from './Servicios/googleMaps';
import { haversineDistanceMeters, SECURITY } from "./constants";

// Cache para direcciones
const addressCache = new Map();
const CACHE_DURATION = 5 * 60 * 1000; // 5 minutos

// Función para limpiar cache viejo
const cleanOldCache = () => {
  const now = Date.now();
  for (const [key, value] of addressCache.entries()) {
    if (now - value.timestamp > CACHE_DURATION * 2) {
      addressCache.delete(key);
    }
  }
};

export const sanitizeInput = (input) => {
  if (input == null) return '';
  const str = typeof input === 'string' ? input : String(input);
  return str
    .trim()
    .replace(/[<>]/g, '')
    .replace(/[^\w\sáéíóúÁÉÍÓÚñÑ.,@\-]/g, '')
    .substring(0, SECURITY.maxInputLength);
};

export const sanitizeHTML = (input) => {
  if (!input) return '';
  const div = document.createElement('div');
  div.textContent = input;
  return div.innerHTML;
};

export const formatDateTime = (isoString) => {
  if (!isoString) return "No disponible";
  try {
    const date = new Date(isoString);
    if (isNaN(date.getTime())) return "Fecha no válida";
    
    return date.toLocaleString("es-MX", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true
    });
  } catch (error) {
    return "Fecha no válida";
  }
};

export const formatDateRelative = (isoString) => {
  if (!isoString) return "";
  
  try {
    const date = new Date(isoString);
    if (isNaN(date.getTime())) return "";
    
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);
    
    if (diffMins < 1) return "Hace unos segundos";
    if (diffMins < 60) return `Hace ${diffMins} min`;
    if (diffHours < 24) return `Hace ${diffHours} h`;
    if (diffDays === 1) return "Ayer";
    if (diffDays < 7) return `Hace ${diffDays} días`;
    
    return formatDateTime(isoString);
  } catch {
    return "";
  }
};

export const formatSize = (bytes) => {
  if (!bytes && bytes !== 0) return "Desconocido";
  if (bytes === 0) return "0 B";
  
  const units = ["B", "KB", "MB", "GB", "TB"];
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  const size = bytes / Math.pow(1024, i);
  
  return `${size.toFixed(1)} ${units[i]}`;
};

// Obtener dirección desde coordenadas usando Google Maps
export const getAddressFromCoords = async (lat, lng) => {
  if (!lat || !lng) {
    return "Coordenadas no disponibles";
  }

  // Verificar caché
  const cacheKey = `${lat.toFixed(6)},${lng.toFixed(6)}`;
  const cached = addressCache.get(cacheKey);
  
  if (cached && (Date.now() - cached.timestamp < CACHE_DURATION)) {
    return cached.address;
  }

  try {
    const address = await googleMapsService.reverseGeocode(lat, lng);
    
    // Guardar en caché
    addressCache.set(cacheKey, {
      address,
      timestamp: Date.now()
    });
    
    // Limpiar cache viejo periódicamente
    if (addressCache.size > 100) {
      cleanOldCache();
    }
    
    return address;
    
  } catch (error) {
    console.error("Error obteniendo dirección:", error);
    return `Coordenadas: ${lat.toFixed(4)}, ${lng.toFixed(4)}`;
  }
};

// Obtener coordenadas desde dirección usando Google Maps
export const getCoordsFromAddress = async (address) => {
  if (!address || typeof address !== 'string' || address.trim().length === 0) {
    console.warn("Dirección no válida para geocodificación");
    return null;
  }

  const trimmedAddress = address.trim();
  
  // Verificar caché
  const cacheKey = `geocode:${trimmedAddress}`;
  const cached = addressCache.get(cacheKey);
  
  if (cached && (Date.now() - cached.timestamp < CACHE_DURATION)) {
    return cached.coords;
  }

  try {
    const result = await googleMapsService.geocode(trimmedAddress);
    
    if (result) {
      // Validar que las coordenadas estén en rango válido
      if (result.lat < -90 || result.lat > 90 || result.lng < -180 || result.lng > 180) {
        throw new Error("Coordenadas fuera de rango");
      }
      
      // Guardar en caché
      addressCache.set(cacheKey, {
        coords: result,
        timestamp: Date.now()
      });
      
      return result;
    }
    
    return null;
    
  } catch (error) {
    console.error("Error geocodificando dirección:", error);
    
    // Fallback para ciudades mexicanas comunes
    const trimmedLower = trimmedAddress.toLowerCase();
    
    if (trimmedLower.includes('mexicali')) {
      return {
        lat: 32.6633,
        lng: -115.4678,
        address: trimmedAddress,
        confidence: 0.3,
        note: 'Ubicación aproximada de Mexicali'
      };
    } else if (trimmedLower.includes('tijuana')) {
      return {
        lat: 32.5149,
        lng: -117.0382,
        address: trimmedAddress,
        confidence: 0.3,
        note: 'Ubicación aproximada de Tijuana'
      };
    } else if (trimmedLower.includes('ciudad de méxico') || trimmedLower.includes('cdmx') || trimmedLower.includes('mexico city')) {
      return {
        lat: 19.4326,
        lng: -99.1332,
        address: trimmedAddress,
        confidence: 0.3,
        note: 'Ubicación aproximada de CDMX'
      };
    }
    
    return null;
  }
};

// Obtener distancia y duración usando Google Maps
export const getDistanceAndDuration = async (origin, destination, mode = "driving") => {
  try {
    let destCoords = destination;
    
    // Si el destino es una dirección string, geocodificarla
    if (typeof destination === "string") {
      const geocoded = await getCoordsFromAddress(destination);
      if (geocoded) {
        destCoords = { lat: geocoded.lat, lng: geocoded.lng };
      } else {
        throw new Error("No se pudo obtener coordenadas del destino");
      }
    }

    if (!origin || !origin.lat || !origin.lng || !destCoords || !destCoords.lat || !destCoords.lng) {
      console.warn("Coordenadas inválidas para cálculo de ruta");
      return this._calculateFallbackMetrics(origin, destCoords, mode);
    }

    // Intentar con Google Maps primero
    const directions = await googleMapsService.getDirections(origin, destCoords, mode);
    
    if (directions) {
      return {
        distance: { 
          text: directions.distanceText, 
          value: directions.distance 
        },
        duration: { 
          text: directions.durationText, 
          value: directions.duration 
        },
        polyline: directions.polyline,
        steps: directions.steps,
        status: "GOOGLE_MAPS",
        destinationCoords: destCoords,
        mode: mode
      };
    }
    
    // Fallback a cálculo Haversine
    return this._calculateFallbackMetrics(origin, destCoords, mode);
    
  } catch (error) {
    console.error("Error calculando ruta:", error);
    
    // Fallback extremo
    if (origin && destCoords) {
      return this._calculateFallbackMetrics(origin, destCoords, mode);
    }
    
    throw error;
  }
};

// Añade esta función auxiliar en utils.js
const _calculateFallbackMetrics = (origin, destination, mode) => {
  try {
    const distance = haversineDistanceMeters(origin.lat, origin.lng, destination.lat, destination.lng);
    
    if (distance === Infinity || isNaN(distance)) {
      throw new Error("Distancia calculada inválida");
    }
    
    // Velocidades según modo de transporte (m/s)
    const speeds = {
      walking: 1.4,
      cycling: 4.2,
      driving: 13.9,
      car: 13.9
    };
    
    const speed = speeds[mode] || speeds.driving;
    const durationSeconds = distance / speed;
    
    return {
      distance: { 
        text: distance >= 1000 ? `${(distance / 1000).toFixed(1)} km` : `${Math.round(distance)} m`, 
        value: distance 
      },
      duration: { 
        text: `${Math.max(1, Math.round(durationSeconds / 60))} min`, 
        value: durationSeconds 
      },
      status: "ESTIMADO",
      destinationCoords: destination,
      mode: mode
    };
  } catch (fallbackError) {
    console.error("Error en cálculo de fallback:", fallbackError);
    
    // Último recurso: valores por defecto
    return {
      distance: { 
        text: "5.0 km", 
        value: 5000 
      },
      duration: { 
        text: "15 min", 
        value: 900 
      },
      status: "DEFAULT",
      destinationCoords: destination,
      mode: mode
    };
  }
};

// Función para obtener URL de mapa estático de Google
export const getStaticMapUrl = (center, markers = [], zoom = 15, size = '600x400', path = null) => {
  return googleMapsService.getStaticMapUrl(center, markers, zoom, size, path);
};

// Función para decodificar polyline de Google Maps
export const decodeGooglePolyline = (encoded) => {
  return googleMapsService.decodePolyline(encoded);
};

// Función para obtener instrucciones móviles mejoradas
export const getMobileLocationInstructions = () => {
  const userAgent = navigator.userAgent;
  
  if (/iPad|iPhone|iPod/.test(userAgent)) {
    return {
      platform: 'iOS',
      steps: [
        'Ve a "Ajustes" > "Privacidad" > "Localización"',
        'Activa "Servicios de localización"',
        'Encuentra tu navegador (Safari/Chrome) en la lista',
        'Selecciona "Permitir mientras se usa la aplicación"'
      ],
      quickTip: 'Si usas Safari, también puedes permitir la ubicación desde el ícono 🔒 en la barra de direcciones.'
    };
  }
  
  if (/Android/.test(userAgent)) {
    return {
      platform: 'Android',
      steps: [
        'Ve a "Configuración" > "Ubicación"',
        'Activa la ubicación',
        'Ve a "Configuración" > "Aplicaciones"',
        'Encuentra tu navegador (Chrome/Firefox)',
        'Ve a "Permisos" > "Ubicación" > "Permitir solo mientras se usa la aplicación"'
      ],
      quickTip: 'En Chrome, también puedes tocar el ícono 🔒 en la barra de direcciones y permitir la ubicación.'
    };
  }
  
  return {
    platform: 'Desktop',
    steps: [
      'Haz clic en el candado 🔒 en la barra de direcciones',
      'Busca "Ubicación" o "Permisos"',
      'Cambia a "Permitir" o "Preguntar siempre"'
    ],
    quickTip: 'Asegúrate de que tu navegador tenga permisos de ubicación en la configuración del sistema.'
  };
};

// Función para formatear duración
export const formatDuration = (seconds) => {
  if (!seconds || seconds === 0) return '0 min';
  
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  
  if (hours > 0) {
    return `${hours}h ${minutes}m`;
  }
  return `${minutes} min`;
};

// Función para formatear distancia
export const formatDistance = (meters) => {
  if (!meters || meters === 0) return '0 m';
  
  if (meters < 1000) {
    return `${Math.round(meters)} m`;
  }
  
  return `${(meters / 1000).toFixed(2)} km`;
};

// Función para generar IDs únicos
export const generateId = (prefix = 'id') => {
  const timestamp = Date.now().toString(36);
  const random = Math.random().toString(36).substr(2, 9);
  return `${prefix}-${timestamp}-${random}`;
};

// Función para validar email
export const validateEmail = (email) => {
  if (!email) return false;
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return re.test(email);
};

// Función para validar teléfono mexicano
export const validatePhoneMX = (phone) => {
  if (!phone) return false;
  const re = /^[+]?[(]?[0-9]{1,4}[)]?[-\s.]?[0-9]{3}[-\s.]?[0-9]{3,4}$/;
  return re.test(phone.replace(/\s/g, ''));
};

// Función para truncar texto
export const truncateText = (text, maxLength = 100) => {
  if (!text) return '';
  if (text.length <= maxLength) return text;
  return text.substr(0, maxLength) + '...';
};

// Función para copiar al portapapeles
export const copyToClipboard = async (text) => {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch (err) {
    console.error('Error al copiar:', err);
    return false;
  }
};

// Función para calcular edad o tiempo transcurrido
export const calculateElapsedTime = (startDate, endDate = new Date()) => {
  try {
    const start = new Date(startDate);
    const end = new Date(endDate);
    
    if (isNaN(start.getTime()) || isNaN(end.getTime())) {
      return null;
    }
    
    const diffMs = end - start;
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    const diffHours = Math.floor((diffMs % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const diffMinutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
    
    return {
      days: diffDays,
      hours: diffHours,
      minutes: diffMinutes,
      totalMinutes: Math.floor(diffMs / (1000 * 60)),
      totalHours: Math.floor(diffMs / (1000 * 60 * 60)),
      totalDays: diffDays
    };
  } catch (error) {
    console.error('Error calculando tiempo transcurrido:', error);
    return null;
  }
};