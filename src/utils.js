
// utils.js - Versión mejorada
import { haversineDistanceMeters } from "./constants";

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

// Función mejorada para obtener dirección
export const getAddressFromCoords = async (lat, lng) => {
  if (!lat || !lng) {
    return "Coordenadas no disponibles";
  }

  try {
    const response = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&accept-language=es`,
      {
        headers: {
          'User-Agent': 'GlecoMedical/1.0 (servicios@glecomedical.com)'
        }
      }
    );
    
    if (response.ok) {
      const data = await response.json();
      if (data.display_name) {
        return data.display_name;
      }
    }
    
    return `Ubicación: ${lat.toFixed(6)}, ${lng.toFixed(6)}`;
  } catch (error) {
    console.warn("Error obteniendo dirección:", error.message);
    return `Coordenadas: ${lat.toFixed(4)}, ${lng.toFixed(4)}`;
  }
};

export const getCoordsFromAddress = async (address) => {
  if (!address || typeof address !== 'string' || address.trim().length === 0) {
    console.warn("Dirección no válida para geocodificación");
    return null;
  }

  const trimmedAddress = address.trim();
  
  // Primero intentar con Nominatim
  try {
    const response = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(trimmedAddress)}&limit=1&accept-language=es`,
      {
        headers: {
          'User-Agent': 'GlecoMedical/1.0 (servicios@glecomedical.com)'
        }
      }
    );
    
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    
    const data = await response.json();
    
    if (data && data.length > 0) {
      return {
        lat: parseFloat(data[0].lat),
        lng: parseFloat(data[0].lon),
        address: data[0].display_name || trimmedAddress,
        confidence: 1
      };
    }
    
  } catch (error) {
    console.warn("Error con Nominatim:", error.message);
  }

  // Segundo intento: OpenCage (si tienes API key)
  try {
    const apiKey = process.env.REACT_APP_OPENCAGE_API_KEY;
    if (apiKey && apiKey !== 'demo_key') {
      const response = await fetch(
        `https://api.opencagedata.com/geocode/v1/json?q=${encodeURIComponent(trimmedAddress)}&key=${apiKey}&language=es&pretty=1`
      );
      
      const data = await response.json();
      
      if (data.results && data.results.length > 0) {
        const result = data.results[0];
        return {
          lat: result.geometry.lat,
          lng: result.geometry.lng,
          address: result.formatted || trimmedAddress,
          confidence: result.confidence
        };
      }
    }
  } catch (error) {
    console.warn("Error con OpenCage:", error.message);
  }

  // Fallback: Buscar coordenadas aproximadas de Mexicali si no se encuentra
  if (trimmedAddress.toLowerCase().includes('mexicali')) {
    return {
      lat: 32.6633,
      lng: -115.4678,
      address: trimmedAddress,
      confidence: 0.5,
      note: 'Ubicación aproximada de Mexicali'
    };
  }

  // Último fallback: coordenadas del centro de México
  return {
    lat: 19.4326,
    lng: -99.1332,
    address: trimmedAddress,
    confidence: 0.1,
    note: 'Ubicación aproximada (centro de México)'
  };
};

// Función para obtener instrucciones móviles
export const getMobileLocationInstructions = () => {
  const userAgent = navigator.userAgent;
  
  if (/iPad|iPhone|iPod/.test(userAgent)) {
    return 'Para habilitar ubicación en iOS:\n1. Ve a Ajustes > Safari\n2. Desplaza a Ubicación\n3. Selecciona "Permitir" o "Preguntar"';
  }
  
  if (/Android/.test(userAgent)) {
    return 'Para habilitar ubicación en Android:\n1. Ve a Configuración > Ubicación\n2. Activa la ubicación\n3. En Chrome/Safari, acepta el permiso';
  }
  
  return 'Habilita la ubicación en los ajustes de tu navegador.';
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
    console.warn("Error calculando ruta:", error.message);
    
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