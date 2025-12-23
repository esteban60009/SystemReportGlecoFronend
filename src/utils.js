// utils.js - VERSIÓN CON API KEY DIRECTA
import { haversineDistanceMeters } from "./constants";

// API Key directa - temporal mientras solucionamos el .env

const OPENCAGE_LIMIT = 1;
const OPENCAGE_LANGUAGE = "es";
// Reemplaza la línea con la API key directa
const OPENCAGE_API_KEY = process.env.REACT_APP_OPENCAGE_API_KEY;

// Agrega validación
if (!OPENCAGE_API_KEY || OPENCAGE_API_KEY === 'tu_api_key_aquí') {
  console.error('⚠️ API Key de OpenCage no configurada. Usa .env file.');
}
export const formatDateTime = (isoString) => {
  if (!isoString) return "No disponible";
  try {
    const date = new Date(isoString);
    return date.toLocaleString("es-MX", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch (error) {
    return "Fecha no válida";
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

export const getAddressFromCoords = async (lat, lng) => {
  if (!lat || !lng) {
    return "Coordenadas no disponibles";
  }

  try {
    const response = await fetch(
      `https://api.opencagedata.com/geocode/v1/json?q=${lat}+${lng}&key=${OPENCAGE_API_KEY}&language=${OPENCAGE_LANGUAGE}&limit=${OPENCAGE_LIMIT}&pretty=1`
    );
    
    if (!response.ok) {
      console.warn(`Error HTTP ${response.status} de OpenCage`);
      return getFallbackAddress(lat, lng);
    }
    
    const data = await response.json();
    
    if (data.results && data.results.length > 0) {
      const result = data.results[0];
      return result.formatted || result.formatted_address || `Coordenadas: ${lat.toFixed(4)}, ${lng.toFixed(4)}`;
    }
    
    return getFallbackAddress(lat, lng);
    
  } catch (error) {
    console.warn("Error obteniendo dirección de OpenCage, usando fallback:", error.message);
    return getFallbackAddress(lat, lng);
  }
};

const getFallbackAddress = (lat, lng) => {
  return `Ubicación: ${lat?.toFixed(4)}, ${lng?.toFixed(4)}`;
};

export const getCoordsFromAddress = async (address) => {
  if (!address || typeof address !== 'string' || address.trim().length === 0) {
    console.warn("Dirección no válida para geocodificación");
    return null;
  }

  try {
    const response = await fetch(
      `https://api.opencagedata.com/geocode/v1/json?q=${encodeURIComponent(address.trim())}&key=${OPENCAGE_API_KEY}&language=es&limit=1`
    );
    
    if (!response.ok) {
      console.warn(`Error HTTP ${response.status} geocodificando dirección`);
      return null;
    }
    
    const data = await response.json();
    
    if (data.results && data.results.length > 0) {
      const result = data.results[0];
      return {
        lat: result.geometry.lat,
        lng: result.geometry.lng,
        address: result.formatted,
        confidence: result.confidence
      };
    }
    
    return null;
    
  } catch (error) {
    console.warn("Error convirtiendo dirección a coordenadas:", error.message);
    return null;
  }
};

export const getDistanceAndDuration = async (origin, destination, mode = "driving") => {
  try {
    let destCoords = destination;
    
    if (typeof destination === "string") {
      const geocoded = await getCoordsFromAddress(destination);
      if (geocoded) {
        destCoords = { lat: geocoded.lat, lng: geocoded.lng };
      } else {
        throw new Error("No se pudo obtener coordenadas del destino");
      }
    }

    if (!origin || !origin.lat || !origin.lng || !destCoords || !destCoords.lat || !destCoords.lng) {
      throw new Error("Coordenadas de origen o destino no válidas");
    }

    const distance = haversineDistanceMeters(origin.lat, origin.lng, destCoords.lat, destCoords.lng);
    
    const speeds = {
      walking: 1.4,
      cycling: 4.2,
      driving: 13.9
    };
    
    const speed = speeds[mode] || speeds.driving;
    const durationSeconds = distance / speed;
    const adjustedDuration = durationSeconds * 1.3;
    
    return {
      distance: { 
        text: `${(distance / 1000).toFixed(1)} km`, 
        value: distance 
      },
      duration: { 
        text: `${Math.max(1, Math.round(adjustedDuration / 60))} min`, 
        value: adjustedDuration 
      },
      status: "ESTIMADO",
      destinationCoords: destCoords
    };
    
  } catch (error) {
    console.warn("Error calculando ruta, usando cálculo simple:", error.message);
    
    if (typeof destination !== "string" && destination && destination.lat && destination.lng) {
      const distance = haversineDistanceMeters(origin.lat, origin.lng, destination.lat, destination.lng);
      const avgSpeedMps = 13.9;
      const durationSeconds = distance / avgSpeedMps;
      
      return {
        distance: { 
          text: `${(distance / 1000).toFixed(1)} km`, 
          value: distance 
        },
        duration: { 
          text: `${Math.max(1, Math.round(durationSeconds / 60))} min`, 
          value: durationSeconds 
        },
        status: "ESTIMADO",
        destinationCoords: destination
      };
    }
    
    throw error;
  }
};