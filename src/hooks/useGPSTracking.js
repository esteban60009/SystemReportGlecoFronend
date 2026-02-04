import { useState, useCallback, useEffect } from 'react';
import { getAddressFromCoords } from '../utils';

export default function useGPSTracking() {
  const [gpsPosition, setGpsPosition] = useState(null);
  const [gpsError, setGpsError] = useState("");
  const [gpsWatchId, setGpsWatchId] = useState(null);
  const [permissionRequested, setPermissionRequested] = useState(false);
  const [isTracking, setIsTracking] = useState(false);

  const processPosition = useCallback(async (position) => {
    try {
      const address = await getAddressFromCoords(
        position.coords.latitude, 
        position.coords.longitude
      );
      
      return {
        lat: position.coords.latitude,
        lng: position.coords.longitude,
        accuracy: position.coords.accuracy,
        altitude: position.coords.altitude,
        altitudeAccuracy: position.coords.altitudeAccuracy,
        heading: position.coords.heading,
        speed: position.coords.speed,
        timestamp: position.timestamp || Date.now(),
        address: address,
        isMoving: position.coords.speed > 0.5
      };
    } catch (error) {
      console.error("Error procesando posición:", error);
      
      return {
        lat: position.coords.latitude,
        lng: position.coords.longitude,
        accuracy: position.coords.accuracy,
        timestamp: position.timestamp || Date.now(),
        address: `Coordenadas: ${position.coords.latitude.toFixed(4)}, ${position.coords.longitude.toFixed(4)}`,
        isMoving: position.coords.speed > 0.5
      };
    }
  }, []);

  const startGPSTracking = useCallback(async () => {
  if (!navigator.geolocation) {
    setGpsError("Geolocalización no soportada por este navegador.");
    return false;
  }

  setPermissionRequested(true);
  setGpsError("");
  setIsTracking(true);

  try {
    const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent);
    const isAndroid = /Android/.test(navigator.userAgent);
    const isMobileDevice = isIOS || isAndroid;
    
    // Ajustar opciones para móviles
    const options = {
      enableHighAccuracy: true,
      timeout: isMobileDevice ? 30000 : 15000, // 30 segundos en móviles
      maximumAge: 0,
      distanceFilter: isMobileDevice ? 50 : 10 // Mayor distancia en móviles
    };

    console.log("Solicitando ubicación con opciones:", options);

    const position = await new Promise((resolve, reject) => {
      navigator.geolocation.getCurrentPosition(resolve, reject, options);
      
      // Timeout adicional por seguridad
      setTimeout(() => {
        reject(new Error("Timeout de geolocalización"));
      }, options.timeout + 5000);
    });

    const positionData = await processPosition(position);
    setGpsPosition(positionData);

    const watchOptions = {
      enableHighAccuracy: true,
      timeout: isMobileDevice ? 35000 : 20000,
      maximumAge: isMobileDevice ? 30000 : 10000,
      distanceFilter: isMobileDevice ? 30 : 15
    };

    const watchId = navigator.geolocation.watchPosition(
      async (pos) => {
        const newPosition = await processPosition(pos);
        setGpsPosition(newPosition);
      },
      (err) => {
        let errorMessage = "Error en seguimiento GPS";
        
        switch(err.code) {
          case err.PERMISSION_DENIED:
            errorMessage = "Permiso de ubicación denegado. ";
            if (isIOS) {
              errorMessage += "\nPara iOS: Ajustes > Safari > Ubicación > Permitir";
            } else if (isAndroid) {
              errorMessage += "\nPara Android: Configuración > Ubicación > Permisos del navegador";
            } else {
              errorMessage += "\nHabilita la ubicación en tu navegador.";
            }
            break;
          case err.POSITION_UNAVAILABLE:
            errorMessage = "GPS no disponible. Activa la ubicación del dispositivo.";
            break;
          case err.TIMEOUT:
            errorMessage = "Tiempo de espera agotado. ";
            errorMessage += isMobileDevice 
              ? "Asegúrate de tener buena señal y GPS activado." 
              : "Verifica los permisos de ubicación.";
            break;
        }
        
        setGpsError(errorMessage);
        setIsTracking(false);
      },
      watchOptions
    );

    setGpsWatchId(watchId);
    return true;

  } catch (error) {
    console.error("Error obteniendo ubicación:", error);
    
    let errorMessage = "No se pudo obtener la ubicación.";
    
    if (error.message?.includes("denied") || error.code === 1) {
      errorMessage = "Permiso de ubicación denegado.\n";
      if (/iPad|iPhone|iPod/.test(navigator.userAgent)) {
        errorMessage += "Para iOS: Ajustes > Safari > Ubicación > Permitir";
      } else if (/Android/.test(navigator.userAgent)) {
        errorMessage += "Para Android: Configuración > Ubicación > Permisos";
      } else {
        errorMessage += "Habilita la ubicación en tu navegador.";
      }
    } else if (error.message?.includes("Timeout") || error.code === 3) {
      errorMessage = "Tiempo de espera agotado.\n";
      errorMessage += "En móvil: Asegúrate de tener GPS y datos móviles activados.";
    }
    
    setGpsError(errorMessage);
    setIsTracking(false);
    
    // Fallback para desarrollo: usar ubicación simulada
    if (process.env.NODE_ENV === 'development') {
      console.log("Usando ubicación simulada para desarrollo");
      const simulatedPosition = {
        lat: 19.4326 + (Math.random() * 0.01 - 0.005),
        lng: -99.1332 + (Math.random() * 0.01 - 0.005),
        accuracy: 50,
        timestamp: Date.now(),
        address: "Ubicación simulada para desarrollo",
        isMoving: false
      };
      setGpsPosition(simulatedPosition);
      return true;
    }
    
    return false;
  }
}, [processPosition]);

  const stopGPSTracking = useCallback(() => {
    if (gpsWatchId !== null) {
      navigator.geolocation.clearWatch(gpsWatchId);
      setGpsWatchId(null);
    }
    setIsTracking(false);
  }, [gpsWatchId]);

  const requestGPSPermission = useCallback(async () => {
    const success = await startGPSTracking();
    if (!success && !permissionRequested) {
      alert("Para habilitar GPS:\n1. Acepta el permiso cuando el navegador lo solicite\n2. Si no aparece, verifica ajustes de ubicación");
    }
    return success;
  }, [startGPSTracking, permissionRequested]);

  useEffect(() => {
    return () => {
      stopGPSTracking();
    };
  }, [stopGPSTracking]);

  return {
    gpsPosition,
    gpsError,
    isTracking,
    startGPSTracking,
    stopGPSTracking,
    requestGPSPermission,
    setGpsError
  };
}