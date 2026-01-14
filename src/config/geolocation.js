// src/config/geolocation.js
export const GEOLOCATION_CONFIG = {
  geocodingServices: [
    {
      name: 'openstreetmap',
      url: (lat, lng) => 
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&accept-language=es`,
      parse: (data) => data.display_name
    }
  ],
  
  mobilePermissions: {
    ios: {
      instructions: 'Para habilitar ubicación en iOS:\n1. Ajustes > Safari > Ubicación > Permitir\n2. O en Chrome: Ajustes > Chrome > Ubicación',
      userAgent: /iPad|iPhone|iPod/
    },
    android: {
      instructions: 'Para habilitar ubicación en Android:\n1. Configuración > Ubicación > Activar\n2. Configuración > Apps > Tu navegador > Permisos > Ubicación',
      userAgent: /Android/
    }
  },
  
  geolocationOptions: {
    enableHighAccuracy: true,
    timeout: 15000,
    maximumAge: 0,
    distanceFilter: 10
  }
};