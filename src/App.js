import { useResponsive } from './Funciones/useResponsive';
import React, { useMemo, useState, useEffect, useCallback } from "react";
import "./App.css";
import LoginScreen from "./LoginScreen";
import { 
  STATUS_OPTIONS, 
  STATUS_COLORS, 
  EQUIPMENT_TYPES, 
  REPORT_TYPES,
  haversineDistanceMeters 
} from "./constants";
import { formatDateTime, formatSize, getAddressFromCoords, getCoordsFromAddress, getDistanceAndDuration } from "./utils";

// ==================== COMPONENTES SEPARADOS ====================

function GPSPermissionRequest({ onGrant, onDeny, isMobile }) {
  return (
    <div className="permission-notice">
      <h4>📱 Permiso de Ubicación Requerido</h4>
      <p>Para usar el seguimiento GPS, necesitamos acceso a tu ubicación.</p>
      <div className="permission-actions">
        <button 
          className="button button-primary"
          onClick={onGrant}
        >
          Permitir Ubicación
        </button>
        <button 
          className="button button-ghost"
          onClick={onDeny}
        >
          Usar Sin GPS
        </button>
      </div>
      {isMobile && (
        <div className="mobile-instructions">
          <p><strong>En iOS:</strong> Ajustes → Safari → Ubicación → Permitir</p>
          <p><strong>En Android:</strong> Configuración → Ubicación → Permitir</p>
        </div>
      )}
    </div>
  );
}

function FormularioInicial({ 
  institucion, 
  setInstitucion, 
  ubicacionUnidad, 
  setUbicacionUnidad,
  onStartService,
  gpsPosition,
  gpsError,
  onRequestGPSPermission,
  isMobile
}) {
  const [error, setError] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();
    
    if (!institucion.trim() || !ubicacionUnidad.trim()) {
      setError("Ambos campos son obligatorios.");
      return;
    }
    
    if (!gpsPosition) {
      setError("Primero activa la ubicación GPS antes de iniciar el servicio.");
      return;
    }
    
    setError("");
    onStartService();
  };

  const renderGPSStatus = () => {
    if (gpsError) {
      return (
        <div className="error-message">
          {gpsError}
        </div>
      );
    }

    if (gpsPosition) {
      return (
        <div>
          <div className="gps-header">
            <div>
              <div className="gps-status-active">
                Ubicación activa
              </div>
              <div className="gps-time">
                Actualizado: {new Date(gpsPosition.timestamp).toLocaleTimeString('es-MX')}
              </div>
            </div>
            <button
              type="button"
              className="button button-secondary small"
              onClick={onRequestGPSPermission}
            >
              Actualizar
            </button>
          </div>
          
          <div className="address-box">
            <div className="address-content">
              <div className="address-text">
                {gpsPosition.address || "Obteniendo dirección..."}
              </div>
            </div>
            
            {gpsPosition.isMoving && (
              <div className="movement-indicator">
                <div className="pulse"></div>
                <span>El empleado se está moviendo - Seguimiento activo</span>
              </div>
            )}
          </div>
        </div>
      );
    }

    return (
      <div className="gps-inactive">
        <div className="gps-icon">📍</div>
        <div className="gps-message">
          La ubicación GPS se activará al iniciar el servicio para trazabilidad
        </div>
        <button
          type="button"
          className="button button-primary"
          onClick={onRequestGPSPermission}
        >
          Activar Ubicación GPS
        </button>
      </div>
    );
  };

  return (
    <div className="card">
      <h2> Alta de Servicio - Paso 1/4</h2>
      <p className="section-description">
        Ingresa los datos de la institución y ubicación donde se realizará el servicio.
      </p>

      <form onSubmit={handleSubmit} className="form-responsive">
        <div className="field">
          <span>Nombre de la Institución *</span>
          <input
            type="text"
            placeholder="Ej: Hospital General, Clínica Especializada..."
            value={institucion}
            onChange={(e) => setInstitucion(e.target.value)}
            maxLength={200}
            autoComplete="organization"
          />
        </div>

        <div className="field">
          <span>Ubicación de la Unidad *</span>
          <input
            type="text"
            placeholder="Ej: Torre Norte, 3er piso, Consultorio 302..."
            value={ubicacionUnidad}
            onChange={(e) => setUbicacionUnidad(e.target.value)}
            maxLength={200}
            autoComplete="street-address"
          />
        </div>

        <div className="field">
          <span>Tipo de Servicio</span>
          <select defaultValue="instalacion">
            {REPORT_TYPES.map(type => (
              <option key={type.value} value={type.value}>
                {type.label}
              </option>
            ))}
          </select>
        </div>

        <div className="gps-panel">
          <h3 className="gps-title"> Ubicación Actual del Empleado</h3>
          {renderGPSStatus()}
        </div>

        {error && <div className="error-message">{error}</div>}

        <div className="form-actions">
          <button 
            type="submit" 
            className="button button-primary full-width-mobile"
            disabled={!gpsPosition}
          >
            <span className="button-text">Iniciar Servicio con Trazabilidad GPS</span>
            <span className="button-text-mobile">Iniciar Servicio</span>
          </button>
          {!gpsPosition && (
            <div className="form-note">
              Nota: Debes activar la ubicación GPS primero
            </div>
          )}
        </div>
      </form>
    </div>
  );
}

function ProgressSteps({ currentStep, steps, isMobile }) {
  const getStepStatus = (stepIndex) => {
    const currentIndex = steps.findIndex(step => step.key === currentStep);
    if (stepIndex < currentIndex) return "completed";
    if (stepIndex === currentIndex) return "current";
    return "pending";
  };

  return (
    <div className="progress-steps">
      <div className="progress-line"></div>
      {steps.map((step, index) => {
        const status = getStepStatus(index);
        return (
          <div key={step.key} className="step-container">
            <div className={`step-circle ${status}`}>
              {status === "completed" ? "✓" : step.number}
            </div>
            <div className="step-label">{step.label}</div>
          </div>
        );
      })}
    </div>
  );
}

function SeguimientoGPS({ 
  reportStep, 
  gpsPosition, 
  destinationCoords, 
  arrivalRadius,
  institucion,
  ubicacionUnidad,
  onArrival,
  onCancel,
  isMobile
}) {
  const [distance, setDistance] = useState(null);
  const [eta, setEta] = useState(null);
  const [locationHistory, setLocationHistory] = useState([]);
  const [calculationType, setCalculationType] = useState("ESTIMADO");

  const stepConfig = [
    { key: "inicial", label: "Registro", number: "1" },
    { key: "en_ruta", label: "En Ruta", number: "2" },
    { key: "en_sitio", label: "En Sitio", number: "3" },
    { key: "completado", label: "Completado", number: "4" }
  ];

  // Guardar historial de ubicaciones
  useEffect(() => {
    if (gpsPosition && reportStep !== "completado") {
      const newLocation = {
        ...gpsPosition,
        timestamp: new Date().toISOString(),
        step: reportStep
      };
      
      setLocationHistory(prev => {
        const updated = [...prev, newLocation];
        // Mantener solo las últimas 50 ubicaciones
        return updated.slice(-50);
      });
    }
  }, [gpsPosition, reportStep]);

  // Calcular distancia y ETA
  useEffect(() => {
    if (reportStep === "en_ruta" && gpsPosition && destinationCoords) {
      const calculateMetrics = async () => {
        try {
          const metrics = await getDistanceAndDuration(
            { lat: gpsPosition.lat, lng: gpsPosition.lng },
            destinationCoords,
            'driving'
          );
          
          setDistance(metrics.distance.value);
          setEta(Math.round(metrics.duration.value / 60));
          setCalculationType(metrics.status);
          
          // Verificar si llegó al destino
          if (metrics.distance.value <= arrivalRadius && reportStep !== "en_sitio") {
            onArrival();
          }
        } catch (error) {
          console.error("Error calculando métricas:", error);
          // Fallback a cálculo simple
          const dist = haversineDistanceMeters(
            gpsPosition.lat,
            gpsPosition.lng,
            destinationCoords.lat,
            destinationCoords.lng
          );
          
          setDistance(dist);
          const avgSpeedMps = 13.9; // ~50 km/h
          const etaSeconds = dist / avgSpeedMps;
          setEta(Math.max(1, Math.round(etaSeconds / 60)));
          setCalculationType("ESTIMADO");
        }
      };
      
      calculateMetrics();
      const intervalId = setInterval(calculateMetrics, 30000); // Actualizar cada 30 segundos
      
      return () => clearInterval(intervalId);
    }
  }, [reportStep, gpsPosition, destinationCoords, arrivalRadius, onArrival]);

  const formatTime = (timestamp) => {
    return new Date(timestamp).toLocaleTimeString('es-MX', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const renderMetrics = () => {
    if (reportStep !== "en_ruta" || !gpsPosition || distance === null) return null;

    return (
      <div className="gps-metrics">
        <div className="metrics-grid">
          <div className="metric-card">
            <div className="metric-label">Distancia al destino</div>
            <div className="metric-value">{(distance / 1000).toFixed(1)} km</div>
          </div>
          
          <div className="metric-card">
            <div className="metric-label">Tiempo estimado</div>
            <div className="metric-value">{eta} min</div>
          </div>
          
          <div className="metric-card">
            <div className="metric-label">Radio de llegada</div>
            <div className="metric-value">{arrivalRadius} m</div>
          </div>
        </div>
        
        <div className="metric-note">
          <small>
            {calculationType === 'ESTIMADO' 
              ? "Cálculo estimado (línea recta)" 
              : "Cálculo basado en ruta real"}
          </small>
        </div>
        
        {distance <= arrivalRadius ? (
          <div className="arrival-message">
            <div className="arrival-icon">✅</div>
            <div>
              <div className="arrival-title">¡Has llegado al sitio!</div>
              <div className="arrival-subtitle">El formulario se habilitará automáticamente</div>
            </div>
          </div>
        ) : (
          <div className="distance-note">
            El estatus cambiará a "En sitio" cuando estés a {arrivalRadius}m del destino
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="card">
      <div className="card-header-responsive">
        <div>
          <h2> Seguimiento del Servicio</h2>
          <p className="section-description">
            {reportStep === "en_ruta" ? "En camino al sitio de servicio" : "Servicio en progreso"}
          </p>
        </div>
        <button
          type="button"
          className="button button-ghost small"
          onClick={onCancel}
        >
          Cancelar
        </button>
      </div>

      <ProgressSteps 
        currentStep={reportStep} 
        steps={stepConfig}
        isMobile={isMobile}
      />

      <div className="destination-info">
        <div className="destination-content">
          <div className="destination-icon">🏥</div>
          <div>
            <div className="destination-name">{institucion}</div>
            <div className="destination-location">{ubicacionUnidad}</div>
          </div>
        </div>
      </div>

      <div className="gps-panel">
        <div className="gps-header">
          <div>
            <div className="gps-title"> Ubicación Actual</div>
            <div className="gps-subtitle">Seguimiento en tiempo real</div>
          </div>
          {gpsPosition && (
            <div className="gps-active-badge">
              ACTIVO
            </div>
          )}
        </div>
        
        {gpsPosition ? (
          <div>
            <div className="address-box">
              <div className="address-content">
                <div className="address-icon"></div>
                <div className="address-details">
                  <div className="address-text-main">
                    {gpsPosition.address || "Dirección no disponible"}
                  </div>
                  <div className="address-time">
                    Actualizado: {formatTime(gpsPosition.timestamp)}
                  </div>
                </div>
              </div>
              
              {gpsPosition.isMoving && (
                <div className="movement-indicator">
                  <div className="pulse"></div>
                  <span>En movimiento - Seguimiento activo</span>
                </div>
              )}
            </div>
            
            {locationHistory.length > 1 && (
              <div className="location-history">
                <div className="history-title">
                  Trazabilidad del Recorrido
                </div>
                <div className="history-subtitle">
                  Últimas ubicaciones registradas:
                </div>
                <div className="history-list">
                  {locationHistory.slice(-3).map((loc, index) => (
                    <div key={index} className="history-item">
                      <div className="history-address">
                        {loc.address?.split(',')[0] || "Ubicación"}
                      </div>
                      <div className="history-time">
                        {formatTime(loc.timestamp)}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="gps-inactive">
            <div className="gps-icon">📍</div>
            <div className="gps-message">
              Esperando activación de GPS...
            </div>
          </div>
        )}
      </div>

      {renderMetrics()}
    </div>
  );
}

// ==================== HOOKS PERSONALIZADOS ====================

function useGPSTracking() {
  const [gpsPosition, setGpsPosition] = useState(null);
  const [gpsError, setGpsError] = useState("");
  const [gpsWatchId, setGpsWatchId] = useState(null);
  const [permissionRequested, setPermissionRequested] = useState(false);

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

    try {
      // Para iOS/Safari, necesitamos manejar permisos especiales
      if (navigator.permissions && navigator.permissions.query) {
        const permission = await navigator.permissions.query({ name: 'geolocation' });
        
        if (permission.state === 'denied') {
          setGpsError('Permiso de ubicación denegado. Por favor habilítalo manualmente en ajustes del navegador.');
          return false;
        }
        
        if (permission.state === 'prompt') {
          // El navegador mostrará el prompt automáticamente
        }
      }

      const options = {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 0,
        distanceFilter: 5
      };

      const position = await new Promise((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, options);
      });

      const positionData = await processPosition(position);
      setGpsPosition(positionData);

      // Iniciar seguimiento continuo
      const watchId = navigator.geolocation.watchPosition(
        async (pos) => {
          const newPosition = await processPosition(pos);
          setGpsPosition(newPosition);
        },
        (err) => {
          let errorMessage = "Error en seguimiento GPS";
          
          switch(err.code) {
            case err.PERMISSION_DENIED:
              errorMessage = "Permiso de ubicación denegado.";
              if (/iPad|iPhone|iPod/.test(navigator.userAgent)) {
                errorMessage += " Ve a Ajustes > Safari > Ubicación.";
              }
              break;
            case err.POSITION_UNAVAILABLE:
              errorMessage = "Información de ubicación no disponible.";
              break;
            case err.TIMEOUT:
              errorMessage = "Tiempo de espera agotado.";
              break;
          }
          
          setGpsError(errorMessage);
        },
        options
      );

      setGpsWatchId(watchId);
      return true;

    } catch (error) {
      console.error("Error obteniendo ubicación:", error);
      
      let errorMessage = "No se pudo obtener la ubicación.";
      if (error.code === error.PERMISSION_DENIED) {
        errorMessage = "Permiso de ubicación denegado. Por favor habilita la ubicación en tu navegador.";
      }
      
      setGpsError(errorMessage);
      return false;
    }
  }, [processPosition]);

  const stopGPSTracking = useCallback(() => {
    if (gpsWatchId !== null) {
      navigator.geolocation.clearWatch(gpsWatchId);
      setGpsWatchId(null);
    }
  }, [gpsWatchId]);

  useEffect(() => {
    return () => {
      stopGPSTracking();
    };
  }, [stopGPSTracking]);

  return {
    gpsPosition,
    gpsError,
    startGPSTracking,
    stopGPSTracking,
    permissionRequested,
    setGpsError
  };
}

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

    // Filtrado por término de búsqueda
    if (searchTerm.trim()) {
      const term = searchTerm.trim().toLowerCase();
      result = result.filter((r) =>
        r.nombre.toLowerCase().includes(term) ||
        (r.institucion && r.institucion.toLowerCase().includes(term)) ||
        (r.ubicacionUnidad && r.ubicacionUnidad.toLowerCase().includes(term))
      );
    }

    // Filtrado por usuario
    if (selectedUserFilter !== "todos") {
      result = result.filter((r) => r.usuario === selectedUserFilter);
    }

    // Ordenamiento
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

// ==================== COMPONENTE PRINCIPAL ====================

function MainApp({ authUser, onLogout }) {
  const { isMobile } = useResponsive();
  
  // Estados principales
  const [reportStep, setReportStep] = useState("inicial");
  const [institucion, setInstitucion] = useState("");
  const [ubicacionUnidad, setUbicacionUnidad] = useState("");
  const [destinationCoords, setDestinationCoords] = useState(null);
  const [arrivalRadius] = useState(100);
  
  // Hooks personalizados
  const {
    gpsPosition,
    gpsError,
    startGPSTracking,
    stopGPSTracking,
    permissionRequested
  } = useGPSTracking();
  
  const {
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
    updateReport
  } = useReportsManagement([]);

  // Cargar borrador guardado
  useEffect(() => {
    const savedDraft = localStorage.getItem('draft_installation');
    if (savedDraft) {
      try {
        const draft = JSON.parse(savedDraft);
        // Podrías cargar el borrador aquí si es necesario
        console.log('Borrador cargado:', draft);
      } catch (error) {
        console.error('Error cargando borrador:', error);
      }
    }
  }, []);

  const handleStartService = useCallback(async () => {
    try {
      let destCoords;
      
      // Intentar geocodificar la dirección
      if (ubicacionUnidad.trim()) {
        const geocoded = await getCoordsFromAddress(ubicacionUnidad);
        
        if (geocoded) {
          destCoords = { lat: geocoded.lat, lng: geocoded.lng };
        } else {
          // Fallback a coordenadas cerca de la posición actual
          destCoords = {
            lat: gpsPosition ? gpsPosition.lat + 0.01 : 19.4326,
            lng: gpsPosition ? gpsPosition.lng + 0.01 : -99.1332
          };
        }
      } else {
        destCoords = {
          lat: gpsPosition ? gpsPosition.lat + 0.01 : 19.4326,
          lng: gpsPosition ? gpsPosition.lng + 0.01 : -99.1332
        };
      }
      
      setDestinationCoords(destCoords);
      setReportStep("en_ruta");
      
      // Crear nuevo reporte de servicio
      const newReport = {
        id: `service-${Date.now()}`,
        nombre: `Servicio: ${institucion}`,
        institucion,
        ubicacionUnidad,
        usuario: authUser.username,
        fechaRegistro: new Date().toISOString(),
        tipoReporte: "instalacion",
        estatus: "en_ruta",
        tipoEquipo: "general",
        requiereGps: true,
        latDestino: destCoords.lat,
        lngDestino: destCoords.lng,
        radioDestino: arrivalRadius,
        etapaActual: "en_ruta",
        ubicacionInicio: gpsPosition ? {
          address: gpsPosition.address,
          lat: gpsPosition.lat,
          lng: gpsPosition.lng,
          timestamp: new Date().toISOString()
        } : null,
        anexos: [],
        firmas: {
          ingeniero: null,
          encargado: null,
          cliente: null
        },
      };
      
      addReport(newReport);
      
    } catch (error) {
      console.error("Error iniciando servicio:", error);
      alert("Error al obtener la ubicación del destino. Usando ubicación simulada.");
      
      // Coordenadas simuladas como fallback
      const simulatedCoords = {
        lat: gpsPosition ? gpsPosition.lat + 0.01 : 19.4326,
        lng: gpsPosition ? gpsPosition.lng + 0.01 : -99.1332
      };
      
      setDestinationCoords(simulatedCoords);
      setReportStep("en_ruta");
      
      const newReport = {
        id: `service-${Date.now()}`,
        nombre: `Servicio: ${institucion}`,
        institucion,
        ubicacionUnidad,
        usuario: authUser.username,
        fechaRegistro: new Date().toISOString(),
        tipoReporte: "instalacion",
        estatus: "en_ruta",
        tipoEquipo: "general",
        requiereGps: true,
        latDestino: simulatedCoords.lat,
        lngDestino: simulatedCoords.lng,
        radioDestino: arrivalRadius,
        etapaActual: "en_ruta",
        ubicacionInicio: gpsPosition ? {
          address: gpsPosition.address,
          lat: gpsPosition.lat,
          lng: gpsPosition.lng,
          timestamp: new Date().toISOString()
        } : null,
        anexos: [],
        firmas: {
          ingeniero: null,
          encargado: null,
          cliente: null
        },
      };
      
      addReport(newReport);
    }
  }, [institucion, ubicacionUnidad, gpsPosition, authUser.username, arrivalRadius, addReport]);

  const handleArrival = useCallback(() => {
    setReportStep("en_sitio");
    
    // Actualizar el reporte más reciente
    if (reports.length > 0) {
      const latestReport = reports[0];
      updateReport(latestReport.id, { 
        estatus: "en_sitio", 
        etapaActual: "en_sitio" 
      });
    }
  }, [reports, updateReport]);

  const handleCompleteService = useCallback((formData) => {
    const completedReport = {
      id: `completed-${Date.now()}`,
      nombre: `Instalación Completada - ${institucion}`,
      tipoArchivo: "formulario",
      tamano: JSON.stringify(formData).length,
      usuario: authUser.username,
      fechaRegistro: new Date().toISOString(),
      fechaCompletado: new Date().toISOString(),
      tipoReporte: "instalacion",
      estatus: "cerrado",
      tipoEquipo: "general",
      requiereGps: true,
      latDestino: destinationCoords?.lat,
      lngDestino: destinationCoords?.lng,
      radioDestino: arrivalRadius,
      latUltima: gpsPosition?.lat,
      lngUltima: gpsPosition?.lng,
      institucion,
      ubicacionUnidad,
      formData,
      anexos: [],
      firmas: {
        ingeniero: formData.firmaEspecialista,
        encargado: null,
        cliente: formData.firmaCliente
      },
      trazabilidadGPS: formData.trazabilidadGPS || []
    };
    
    addReport(completedReport);
    setReportStep("completado");
    stopGPSTracking();
    
    setTimeout(() => {
      alert('Servicio completado exitosamente. El reporte ha sido guardado en el histórico.');
      
      // Resetear formulario
      setInstitucion("");
      setUbicacionUnidad("");
      setReportStep("inicial");
      setDestinationCoords(null);
    }, 500);
  }, [institucion, authUser.username, destinationCoords, arrivalRadius, gpsPosition, addReport, stopGPSTracking, ubicacionUnidad]);

  const handleCancelService = useCallback(() => {
    if (window.confirm('¿Estás seguro de cancelar este servicio? Los datos no guardados se perderán.')) {
      setInstitucion("");
      setUbicacionUnidad("");
      setReportStep("inicial");
      setDestinationCoords(null);
      stopGPSTracking();
    }
  }, [stopGPSTracking]);

  const handleRequestGPSPermission = useCallback(async () => {
    const success = await startGPSTracking();
    if (!success && !permissionRequested) {
      // Mostrar instrucciones para el usuario
      alert("Para habilitar GPS, por favor:\n1. Acepta el permiso de ubicación\n2. Si no aparece, verifica los ajustes de tu navegador");
    }
  }, [startGPSTracking, permissionRequested]);

  // Renderizar flujo de servicio
  const renderServiceFlow = useCallback(() => {
    switch(reportStep) {
      case "inicial":
        return (
          <FormularioInicial
            institucion={institucion}
            setInstitucion={setInstitucion}
            ubicacionUnidad={ubicacionUnidad}
            setUbicacionUnidad={setUbicacionUnidad}
            onStartService={handleStartService}
            gpsPosition={gpsPosition}
            gpsError={gpsError}
            onRequestGPSPermission={handleRequestGPSPermission}
            isMobile={isMobile}
          />
        );
        
      case "en_ruta":
      case "en_sitio":
        return (
          <>
            <SeguimientoGPS
              reportStep={reportStep}
              gpsPosition={gpsPosition}
              destinationCoords={destinationCoords}
              arrivalRadius={arrivalRadius}
              institucion={institucion}
              ubicacionUnidad={ubicacionUnidad}
              onArrival={handleArrival}
              onCancel={handleCancelService}
              isMobile={isMobile}
            />
            
            {reportStep === "en_sitio" ? (
              <div className="card">
                <h2>Formulario de Instalación</h2>
                <p className="section-description">
                  Complete el formulario de instalación para finalizar el servicio.
                </p>
                <div className="preparation-box">
                  <div className="destination-preview">
                    <div className="destination-icon">🏥</div>
                    <div>
                      <div className="destination-name">{institucion}</div>
                      <div className="destination-location">{ubicacionUnidad}</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="button button-primary"
                    onClick={() => {
                      // Aquí iría la lógica para abrir el visor de instalación
                      // Por ahora mostramos un mensaje
                      alert('Abrir formulario de instalación');
                    }}
                  >
                    Abrir Formulario de Instalación
                  </button>
                </div>
              </div>
            ) : (
              <div className="card">
                <h2> En camino al sitio</h2>
                <p className="section-description">
                  Dirigiéndose a la ubicación del servicio. El formulario de instalación se habilitará automáticamente al llegar.
                </p>
                
                <div className="preparation-box">
                  <div className="destination-preview">
                    <div className="destination-icon">🏥</div>
                    <div>
                      <div className="destination-name">{institucion}</div>
                      <div className="destination-location">{ubicacionUnidad}</div>
                    </div>
                  </div>
                  
                  <div className="preparation-list">
                    <div className="preparation-title">Preparación recomendada:</div>
                    <ul>
                      <li>Verificar equipo de herramientas</li>
                      <li>Revisar checklist de instalación</li>
                      <li>Confirmar materiales necesarios</li>
                      <li>Preparar documentación del equipo</li>
                    </ul>
                  </div>
                </div>
              </div>
            )}
          </>
        );
        
      case "completado":
        return (
          <div className="card">
            <h2>Servicio Completado</h2>
            <p className="section-description">
              El servicio ha sido finalizado exitosamente. El reporte ha sido guardado en el histórico.
            </p>
            
            <div className="completion-card">
              <div className="completion-icon">🎉</div>
              <div className="completion-title">¡Servicio Finalizado!</div>
              <div className="completion-message">
                El reporte de instalación para <strong>{institucion}</strong> ha sido registrado exitosamente.
              </div>
              
              <button
                type="button"
                className="button button-primary"
                onClick={() => {
                  setInstitucion("");
                  setUbicacionUnidad("");
                  setReportStep("inicial");
                }}
              >
                Iniciar Nuevo Servicio
              </button>
            </div>
          </div>
        );
        
      default:
        return null;
    }
  }, [reportStep, institucion, ubicacionUnidad, gpsPosition, gpsError, isMobile, destinationCoords, arrivalRadius, handleStartService, handleRequestGPSPermission, handleArrival, handleCancelService]);

  // Títulos dinámicos
  const getAppTitle = useCallback(() => {
    switch(reportStep) {
      case "inicial": return "Alta de Servicio";
      case "en_ruta": return "En Ruta al Sitio";
      case "en_sitio": return "Servicio en Sitio";
      case "completado": return "Servicio Completado";
      default: return "Panel de Reportes";
    }
  }, [reportStep]);

  const getAppSubtitle = useCallback(() => {
    switch(reportStep) {
      case "inicial": return "Complete los datos para iniciar un nuevo servicio";
      case "en_ruta": return `Dirigiéndose a: ${institucion}`;
      case "en_sitio": return `Realizando servicio en: ${ubicacionUnidad}`;
      case "completado": return "Servicio finalizado exitosamente";
      default: return "Sistema profesional de gestión de reportes y servicios";
    }
  }, [reportStep, institucion, ubicacionUnidad]);

  return (
    <div className="app">
      <header className={`app-header ${isMobile ? 'mobile-header' : ''}`}>
        <div className="header-title">
          <h1>{getAppTitle()}</h1>
          <p className="app-subtitle">
            {getAppSubtitle()}
          </p>
        </div>
        <div className={`header-right ${isMobile ? 'mobile-header-right' : ''}`}>
          <div className="user-chip">
            <span className="user-avatar">
              {authUser.username[0]?.toUpperCase()}
            </span>
            <div className="user-meta">
              <span className="user-name">
                {authUser.username}
              </span>
              <span className="user-role">
                {authUser.role === "ingeniero" ? "Ing. Servicio" : 
                 authUser.role === "supervisor" ? "Supervisor" : 
                 authUser.role === "admin" ? "Administrador" : authUser.role}
              </span>
            </div>
          </div>
          
          {reportStep !== "inicial" && reportStep !== "completado" && (
            <button
              type="button"
              className="button button-ghost small"
              onClick={handleCancelService}
            >
              Cancelar Servicio
            </button>
          )}
          
          <button
            className="button button-text logout-button"
            onClick={onLogout}
          >
            Cerrar Sesión
          </button>
        </div>
      </header>

      <main className="app-main">
        {renderServiceFlow()}
        
        {reportStep !== "en_sitio" && (
          <section className="card card--wide">
            <div className="card-header">
              <div>
                <h2> Histórico de Reportes</h2>
                <p className="section-description">
                  Visualiza todos los reportes, servicios, estatus, anexos y firmas.
                </p>
              </div>

              <div className={`toolbar ${isMobile ? 'mobile-toolbar' : ''}`}>
                <div className={`toolbar-group ${isMobile ? 'mobile-toolbar-group' : ''}`}>
                  <label className={`field ${isMobile ? 'mobile-field' : 'field-inline'}`}>
                    <span>Buscar</span>
                    <input
                      type="text"
                      placeholder="Buscar por nombre, institución o ubicación..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                    />
                  </label>

                  <label className={`field ${isMobile ? 'mobile-field' : 'field-inline'}`}>
                    <span>Filtrar por usuario</span>
                    <select
                      value={selectedUserFilter}
                      onChange={(e) => setSelectedUserFilter(e.target.value)}
                    >
                      <option value="todos">Todos los usuarios</option>
                      {distinctUsers.map((user) => (
                        <option key={user} value={user}>
                          {user}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className={`field ${isMobile ? 'mobile-field' : 'field-inline'}`}>
                    <span>Ordenar por</span>
                    <select
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value)}
                    >
                      <option value="fecha_desc">Más recientes primero</option>
                      <option value="fecha_asc">Más antiguos primero</option>
                      <option value="nombre_asc">Nombre (A → Z)</option>
                      <option value="nombre_desc">Nombre (Z → A)</option>
                    </select>
                  </label>
                </div>
              </div>
            </div>

            <div className="table-wrapper">
              {filteredAndSortedReports.length === 0 ? (
                <div className="empty-state">
                  <p>No hay reportes registrados todavía.</p>
                  <p className="empty-state-subtitle">
                    Una vez que cargues archivos o completes servicios, aparecerán listados aquí.
                  </p>
                </div>
              ) : (
                // Aquí iría la tabla de reportes (simplificado por brevedad)
                <div className="reports-list">
                  {filteredAndSortedReports.map(report => (
                    <div key={report.id} className="report-item">
                      <div className="report-item-header">
                        <span className="file-icon">
                          {report.tipoArchivo === "formulario" ? "📋" : "📎"}
                        </span>
                        <span className="report-name">{report.nombre}</span>
                        <span className="report-status" style={{
                          backgroundColor: STATUS_COLORS[report.estatus] || STATUS_COLORS.pendiente
                        }}>
                          {STATUS_OPTIONS.find(s => s.value === report.estatus)?.label}
                        </span>
                      </div>
                      <div className="report-item-meta">
                        <span>{report.usuario}</span>
                        <span>{formatDateTime(report.fechaRegistro)}</span>
                        <button
                          type="button"
                          className="button button-ghost small"
                          onClick={() => toggleExpand(report.id)}
                        >
                          {expandedId === report.id ? "Ocultar" : "Detalles"}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}

// ==================== COMPONENTE APP PRINCIPAL ====================

function App() {
  const [authUser, setAuthUser] = useState(() => {
    // Intentar cargar usuario de localStorage al inicio
    const savedUser = localStorage.getItem("auth");
    return savedUser ? JSON.parse(savedUser) : null;
  });

  if (!authUser) {
    return <LoginScreen onLogin={setAuthUser} />;
  }

  return (
    <MainApp
      authUser={authUser}
      onLogout={() => {
        localStorage.removeItem("auth");
        setAuthUser(null);
      }}
    />
  );
}

export default App;