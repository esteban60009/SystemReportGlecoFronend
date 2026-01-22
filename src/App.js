
import React, { useState, useEffect, useCallback, useMemo } from "react";
import "./App.css";
import LoginScreen from "./LoginScreen";
import { 
  STATUS_OPTIONS, 
  STATUS_COLORS, 
  EQUIPMENT_TYPES, 
  REPORT_TYPES,
  haversineDistanceMeters 
} from "./constants";
import { formatDateTime, getAddressFromCoords, getCoordsFromAddress, getDistanceAndDuration } from "./utils";
import { useResponsive } from './Funciones/useResponsive';
import useReportsManagement from './Funciones/useReportsManagement';
import MapTracking from "./Componentes/MapTracking";

// ==================== COMPONENTES NUEVOS ====================

function EsperaPiezaForm({ 
  institucion, 
  ubicacionUnidad,
  onProceedToRoute,
  onCancel,
  isMobile 
}) {
  const [piezaInfo, setPiezaInfo] = useState({
    codigo: '',
    descripcion: '',
    proveedor: '',
    fechaEstimada: '',
    observaciones: ''
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!piezaInfo.codigo.trim()) {
      alert("El código de pieza es obligatorio");
      return;
    }
    onProceedToRoute(piezaInfo);
  };

  return (
    <div className="card">
      <div className="card-header-responsive">
        <div>
          <h2> En Espera de Pieza</h2>
          <p className="section-description">
            Registra los detalles de la pieza pendiente para continuar.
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

      <div className="destination-info">
        <div className="destination-content">
          <div className="destination-icon">🏥</div>
          <div>
            <div className="destination-name">{institucion}</div>
            <div className="destination-location">{ubicacionUnidad}</div>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="form-responsive">
        <div className="field-group">
          <div className="field">
            <span>Código de Pieza *</span>
            <input
              type="text"
              placeholder="Ej: PZ-2024-001"
              value={piezaInfo.codigo}
              onChange={(e) => setPiezaInfo({...piezaInfo, codigo: e.target.value})}
              required
            />
          </div>

          <div className="field">
            <span>Descripción</span>
            <input
              type="text"
              placeholder="Ej: Sensor, Válvula, Placa, etc."
              value={piezaInfo.descripcion}
              onChange={(e) => setPiezaInfo({...piezaInfo, descripcion: e.target.value})}
            />
          </div>
        </div>

        <div className="field-group">
          <div className="field">
            <span>Proveedor</span>
            <input
              type="text"
              placeholder="Nombre del proveedor"
              value={piezaInfo.proveedor}
              onChange={(e) => setPiezaInfo({...piezaInfo, proveedor: e.target.value})}
            />
          </div>

          <div className="field">
            <span>Fecha Estimada</span>
            <input
              type="date"
              value={piezaInfo.fechaEstimada}
              onChange={(e) => setPiezaInfo({...piezaInfo, fechaEstimada: e.target.value})}
            />
          </div>
        </div>

        <div className="field">
          <span>Observaciones</span>
          <textarea
            placeholder="Detalles adicionales sobre la pieza pendiente..."
            value={piezaInfo.observaciones}
            onChange={(e) => setPiezaInfo({...piezaInfo, observaciones: e.target.value})}
            rows="3"
          />
        </div>

        <div className="info-notice">
          <div className="notice-icon">ℹ️</div>
          <div className="notice-content">
            <p><strong>Nota:</strong> El servicio permanecerá en "En espera de pieza" hasta que tengas todos los materiales. Procede a "En Ruta" cuando estés listo.</p>
          </div>
        </div>

        <div className="form-actions">
          <button 
            type="submit" 
            className="button button-primary"
          >
            Proceder a "En Ruta"
          </button>
          <button 
            type="button" 
            className="button button-ghost"
            onClick={onCancel}
          >
            Cancelar Servicio
          </button>
        </div>
      </form>
    </div>
  );
}

function EsperaFirmaForm({ 
  institucion, 
  ubicacionUnidad,
  onComplete,
  onCancel 
}) {
  const [firmaInfo, setFirmaInfo] = useState({
    personaContacto: '',
    telefono: '',
    email: '',
    motivoPendiente: '',
    fechaSeguimiento: ''
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!firmaInfo.personaContacto.trim()) {
      alert("La persona de contacto es obligatoria");
      return;
    }
    onComplete(firmaInfo);
  };

  return (
    <div className="card">
      <div className="card-header-responsive">
        <div>
          <h2> En Espera de Firma</h2>
          <p className="section-description">
            Registra la información para seguimiento de la firma pendiente.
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

      <div className="destination-info">
        <div className="destination-content">
          <div className="destination-icon"></div>
          <div>
            <div className="destination-name">{institucion}</div>
            <div className="destination-location">{ubicacionUnidad}</div>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="form-responsive">
        <div className="field-group">
          <div className="field">
            <span>Persona de Contacto *</span>
            <input
              type="text"
              placeholder="Nombre de quien firmará"
              value={firmaInfo.personaContacto}
              onChange={(e) => setFirmaInfo({...firmaInfo, personaContacto: e.target.value})}
              required
            />
          </div>

          <div className="field">
            <span>Teléfono</span>
            <input
              type="tel"
              placeholder="Número de contacto"
              value={firmaInfo.telefono}
              onChange={(e) => setFirmaInfo({...firmaInfo, telefono: e.target.value})}
            />
          </div>
        </div>

        <div className="field-group">
          <div className="field">
            <span>Email</span>
            <input
              type="email"
              placeholder="correo@ejemplo.com"
              value={firmaInfo.email}
              onChange={(e) => setFirmaInfo({...firmaInfo, email: e.target.value})}
            />
          </div>

          <div className="field">
            <span>Fecha de Seguimiento</span>
            <input
              type="date"
              value={firmaInfo.fechaSeguimiento}
              onChange={(e) => setFirmaInfo({...firmaInfo, fechaSeguimiento: e.target.value})}
            />
          </div>
        </div>

        <div className="field">
          <span>Motivo de Firma Pendiente</span>
          <select
            value={firmaInfo.motivoPendiente}
            onChange={(e) => setFirmaInfo({...firmaInfo, motivoPendiente: e.target.value})}
          >
            <option value="">Selecciona un motivo</option>
            <option value="persona_ausente">Persona autorizada ausente</option>
            <option value="documentacion_pendiente">Documentación pendiente</option>
            <option value="revision_legal">Revisión legal requerida</option>
            <option value="otro">Otro motivo</option>
          </select>
        </div>

        <div className="info-notice">
          <div className="notice-icon">📋</div>
          <div className="notice-content">
            <p><strong>Importante:</strong> El reporte permanecerá en este estado hasta obtener la firma. Puedes marcar como "Cerrado" si la firma se gestionará por otro medio.</p>
          </div>
        </div>

        <div className="form-actions">
          <button 
            type="submit" 
            className="button button-primary"
          >
            Marcar como Cerrado
          </button>
          <button 
            type="button" 
            className="button button-ghost"
            onClick={onCancel}
          >
            Volver a "En Sitio"
          </button>
        </div>
      </form>
    </div>
  );
}

// ==================== COMPONENTES EXISTENTES ACTUALIZADOS ====================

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
  const [showPiezaOption, setShowPiezaOption] = useState(false);
  const [destinationCoords, setDestinationCoords] = useState(null);
  const [distanceInfo, setDistanceInfo] = useState({ distance: null, eta: null });
  const [arrivalRadius] = useState(100);
  const [calculating, setCalculating] = useState(false);

  const sanitizeInput = (input) => {
    if (typeof input !== 'string') return '';
    return input
      .trim()
      .replace(/[<>]/g, '')
      .substring(0, 200);
  };

  const handleInputChange = (setter) => (e) => {
    const sanitized = sanitizeInput(e.target.value);
    setter(sanitized);
  };

  const calculateDistanceToDestination = useCallback(async (destAddress) => {
    if (!gpsPosition || !destAddress.trim()) {
      setDistanceInfo({ distance: null, eta: null });
      return;
    }

    setCalculating(true);
    
    try {
      const destCoords = await getCoordsFromAddress(destAddress);
      
      if (!destCoords) {
        setDistanceInfo({ 
          distance: null, 
          eta: null
        });
        return;
      }

      setDestinationCoords(destCoords);

      const distance = haversineDistanceMeters(
        gpsPosition.lat,
        gpsPosition.lng,
        destCoords.lat,
        destCoords.lng
      );

      const avgSpeedMps = 13.9;
      const etaSeconds = distance / avgSpeedMps;
      const etaMinutes = Math.max(1, Math.round(etaSeconds / 60));

      setDistanceInfo({
        distance,
        eta: etaMinutes
      });

    } catch (error) {
      console.error("Error calculando distancia:", error);
      setDistanceInfo({ 
        distance: null, 
        eta: null
      });
    } finally {
      setCalculating(false);
    }
  }, [gpsPosition]);

  useEffect(() => {
    if (ubicacionUnidad.trim()) {
      const timeoutId = setTimeout(() => {
        calculateDistanceToDestination(ubicacionUnidad);
      }, 1000);
      
      return () => clearTimeout(timeoutId);
    } else {
      setDistanceInfo({ distance: null, eta: null });
    }
  }, [ubicacionUnidad, calculateDistanceToDestination]);

  const handleSubmit = (e) => {
    e.preventDefault();
    
    const safeInstitucion = sanitizeInput(institucion);
    const safeUbicacion = sanitizeInput(ubicacionUnidad);
    
    if (!safeInstitucion || !safeUbicacion) {
      setError("Ambos campos son obligatorios.");
      return;
    }
    
    if (!gpsPosition) {
      setError("Activa la ubicación GPS antes de iniciar.");
      return;
    }
    
    setError("");
    
    if (showPiezaOption) {
      onStartService("en_espera_pieza", destinationCoords);
    } else {
      onStartService("en_ruta", destinationCoords);
    }
  };

  const renderDistanceInfo = () => {
    if (!gpsPosition || !distanceInfo.distance || calculating) {
      if (calculating && ubicacionUnidad.trim() && gpsPosition) {
        return (
          <div className="calculating-indicator">
            <div className="spinner"></div>
            <span>Calculando distancia...</span>
          </div>
        );
      }
      return null;
    }

    return (
      <div className="distance-info-card">
        <div className="distance-title">
          <span className="distance-icon">📍</span>
          DISTANCIA AL DESTINO
        </div>
        
        <div className="distance-metrics">
          <div className="metric-item">
            <div className="metric-value">{(distanceInfo.distance / 1000).toFixed(1)} km</div>
            <div className="metric-label">Distancia</div>
          </div>
          
          <div className="metric-item">
            <div className="metric-value">{distanceInfo.eta} min</div>
            <div className="metric-label">Tiempo estimado</div>
          </div>
          
          <div className="metric-item">
            <div className="metric-value">{arrivalRadius} m</div>
            <div className="metric-label">Radio de llegada</div>
          </div>
        </div>
        
        <div className="distance-note">
          <small>Cálculo estimado (línea recta)</small>
        </div>
        
        {distanceInfo.distance <= arrivalRadius ? (
          <div className="arrival-message success">
            <span className="arrival-icon">✅</span>
            <span>¡Estás dentro del radio de llegada! ({(distanceInfo.distance).toFixed(0)}m)</span>
          </div>
        ) : (
          <div className="distance-notice">
            Cambiará a "En sitio" cuando estés a {arrivalRadius}m del destino
          </div>
        )}
      </div>
    );
  };

  const renderGPSStatus = () => {
    if (gpsError) {
      return (
        <div className="error-message">
          <strong>Error GPS:</strong> {gpsError}
          <div className="gps-error-help">
            <button
              type="button"
              className="button button-text small"
              onClick={onRequestGPSPermission}
            >
              Reintentar
            </button>
          </div>
        </div>
      );
    }

    if (gpsPosition) {
      return (
        <div>
          <div className="gps-header">
            <div>
              <div className="gps-status-active">
                <span className="icon">📍</span> Ubicación activa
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
              <div className="address-icon">📍</div>
              <div className="address-details">
                <div className="address-text">
                  <strong>Dirección:</strong> {gpsPosition.address || "Obteniendo dirección..."}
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
        </div>
      );
    }

    return (
      <div className="gps-inactive">
        <div className="gps-icon">📍</div>
        <div className="gps-message">
          La ubicación GPS se activará para trazabilidad del servicio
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
      <h2> Alta de Servicio - Paso 1/6</h2>
      <p className="section-description">
        Ingresa los datos de la institución y ubicación del servicio.
      </p>

      <form onSubmit={handleSubmit} className="form-responsive">
        <div className="field">
          <span>Nombre de la Institución *</span>
          <input
            type="text"
            placeholder="Ej: Hospital General, Clínica..."
            value={institucion}
            onChange={handleInputChange(setInstitucion)}
            maxLength={200}
            autoComplete="organization"
          />
        </div>

        <div className="field">
          <span>Ubicación de la Unidad *</span>
          <input
            type="text"
            placeholder="Ej: C. del Hospital, Centro Cívico, 21000 Mexicali, B.C"
            value={ubicacionUnidad}
            onChange={handleInputChange(setUbicacionUnidad)}
            maxLength={200}
            autoComplete="street-address"
          />
        </div>

        {renderDistanceInfo()}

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

        <div className="field checkbox-field">
          <label className="checkbox-label">
            <input
              type="checkbox"
              checked={showPiezaOption}
              onChange={(e) => setShowPiezaOption(e.target.checked)}
            />
            <span>¿Requiere pieza/material pendiente?</span>
          </label>
          <small className="checkbox-description">
            Marca esta opción si el servicio está pendiente por piezas o materiales
          </small>
        </div>

        <div className="gps-panel">
          <h3 className="gps-title"> Ubicación Actual</h3>
          {renderGPSStatus()}
        </div>

        {error && <div className="error-message">{error}</div>}

        <div className="form-actions">
          <button 
            type="submit" 
            className="button button-primary full-width-mobile"
            disabled={!gpsPosition}
          >
            <span className="button-text">
              {showPiezaOption ? "Iniciar (Espera de Pieza)" : "Iniciar Servicio"}
            </span>
          </button>
          {!gpsPosition && (
            <div className="form-note">
              Debes activar la ubicación GPS primero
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
    { key: "en_espera_pieza", label: "Espera Pieza", number: "2" },
    { key: "en_ruta", label: "En Ruta", number: "3" },
    { key: "en_sitio", label: "En Sitio", number: "4" },
    { key: "en_espera_firma", label: "Espera Firma", number: "5" },
    { key: "cerrado", label: "Completado", number: "6" }
  ];

  const shouldShowGPSTracking = ["en_ruta", "en_sitio"].includes(reportStep);

  useEffect(() => {
    if (gpsPosition && shouldShowGPSTracking) {
      const newLocation = {
        ...gpsPosition,
        timestamp: new Date().toISOString(),
        step: reportStep
      };
      
      setLocationHistory(prev => {
        const updated = [...prev, newLocation];
        return updated.slice(-50);
      });
    }
  }, [gpsPosition, reportStep, shouldShowGPSTracking]);

  useEffect(() => {
    if (shouldShowGPSTracking && gpsPosition && destinationCoords) {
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
          
          if (metrics.distance.value <= arrivalRadius && reportStep === "en_ruta") {
            onArrival();
          }
        } catch (error) {
          console.error("Error calculando métricas:", error);
          const dist = haversineDistanceMeters(
            gpsPosition.lat,
            gpsPosition.lng,
            destinationCoords.lat,
            destinationCoords.lng
          );
          
          setDistance(dist);
          const avgSpeedMps = 13.9;
          const etaSeconds = dist / avgSpeedMps;
          setEta(Math.max(1, Math.round(etaSeconds / 60)));
          setCalculationType("ESTIMADO");
        }
      };
      
      calculateMetrics();
      const intervalId = setInterval(calculateMetrics, 30000);
      
      return () => clearInterval(intervalId);
    }
  }, [reportStep, gpsPosition, destinationCoords, arrivalRadius, onArrival, shouldShowGPSTracking]);

  const formatTime = (timestamp) => {
    return new Date(timestamp).toLocaleTimeString('es-MX', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const renderMetrics = () => {
    if (!shouldShowGPSTracking || !gpsPosition || distance === null) return null;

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
        
        {distance <= arrivalRadius && reportStep === "en_ruta" ? (
          <div className="arrival-message">
            <div className="arrival-icon">✅</div>
            <div>
              <div className="arrival-title">¡Has llegado al sitio!</div>
              <div className="arrival-subtitle">Cambiando a "En Sitio"</div>
            </div>
          </div>
        ) : (
          <div className="distance-note">
            Cambiará a "En sitio" cuando estés a {arrivalRadius}m del destino
          </div>
        )}
      </div>
    );
  };

  const memoizedProgressSteps = useMemo(() => (
    <ProgressSteps 
      currentStep={reportStep} 
      steps={stepConfig}
      isMobile={isMobile}
    />
  ), [reportStep, isMobile]);

  return (
    <div className="card">
      <div className="card-header-responsive">
        <div>
          <h2> Seguimiento del Servicio</h2>
          <p className="section-description">
            {reportStep === "en_ruta" ? "En camino al sitio de servicio" : 
             reportStep === "en_sitio" ? "Realizando servicio en sitio" :
             reportStep === "en_espera_pieza" ? "Esperando pieza/material" :
             reportStep === "en_espera_firma" ? "Esperando firma del cliente" :
             "Seguimiento del servicio"}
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

      {memoizedProgressSteps}

      <div className="destination-info">
        <div className="destination-content">
          <div className="destination-icon">🏥</div>
          <div className="destination-details">
            <div className="destination-name">{institucion}</div>
            <div className="destination-location">{ubicacionUnidad}</div>
            <div className="destination-status">
              <span className={`status-badge status-${reportStep}`}>
                {STATUS_OPTIONS.find(s => s.value === reportStep)?.label || reportStep}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* MAPA EN TIEMPO REAL */}
      {(reportStep === "en_ruta" || reportStep === "en_sitio") && (
        <div className="map-section">
          <h3 className="map-title">📍 Mapa de Ruta</h3>
          <MapTracking
            currentPosition={gpsPosition}
            destination={destinationCoords ? {
              lat: destinationCoords.lat,
              lng: destinationCoords.lng,
              address: ubicacionUnidad
            } : null}
            arrivalRadius={arrivalRadius}
            height={isMobile ? 300 : 400}
            showRoute={reportStep === "en_ruta"}
          />
        </div>
      )}

      {shouldShowGPSTracking && (
        <>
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
                    <div className="address-icon">📍</div>
                    <div className="address-details">
                      <div className="address-text-main">
                        {gpsPosition.address || "Obteniendo dirección..."}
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
                    <div className="history-header">
                      <div className="history-title">
                        Trazabilidad del Recorrido
                      </div>
                      <div className="history-subtitle">
                        Últimas ubicaciones registradas:
                      </div>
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
        </>
      )}
    </div>
  );
}

// ==================== HOOK GPSTRACKING MEJORADO ====================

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
      const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent);
      const isAndroid = /Android/.test(navigator.userAgent);
      const isMobileDevice = isIOS || isAndroid;
      
      const options = {
        enableHighAccuracy: true,
        timeout: isIOS ? 10000 : 15000,
        maximumAge: 0,
        distanceFilter: isMobileDevice ? 20 : 10
      };

      const position = await new Promise((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, options);
      });

      const positionData = await processPosition(position);
      setGpsPosition(positionData);

      const watchOptions = {
        enableHighAccuracy: true,
        timeout: isIOS ? 15000 : 20000,
        maximumAge: isMobileDevice ? 10000 : 0,
        distanceFilter: isMobileDevice ? 25 : 15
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
                errorMessage += "Ve a Ajustes > Safari > Ubicación > Permitir";
              } else if (isAndroid) {
                errorMessage += "Ve a Configuración > Ubicación > Permisos del navegador";
              } else {
                errorMessage += "Habilita la ubicación en tu navegador.";
              }
              break;
            case err.POSITION_UNAVAILABLE:
              errorMessage = "GPS no disponible. Activa la ubicación del dispositivo.";
              break;
            case err.TIMEOUT:
              errorMessage = "Tiempo de espera agotado. Intenta nuevamente.";
              break;
          }
          
          setGpsError(errorMessage);
        },
        watchOptions
      );

      setGpsWatchId(watchId);
      return true;

    } catch (error) {
      console.error("Error obteniendo ubicación:", error);
      
      let errorMessage = "No se pudo obtener la ubicación.";
      if (error.code === 1) {
        errorMessage = "Permiso de ubicación denegado. ";
        if (/iPad|iPhone|iPod/.test(navigator.userAgent)) {
          errorMessage += "Para iOS: Ajustes > Safari > Ubicación > Permitir";
        } else if (/Android/.test(navigator.userAgent)) {
          errorMessage += "Para Android: Configuración > Ubicación > Permisos";
        } else {
          errorMessage += "Habilita la ubicación en tu navegador.";
        }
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

// ==================== COMPONENTE PRINCIPAL ACTUALIZADO ====================

function MainApp({ authUser, onLogout }) {
  const { isMobile } = useResponsive();
  
  const [reportStep, setReportStep] = useState("inicial");
  const [institucion, setInstitucion] = useState("");
  const [ubicacionUnidad, setUbicacionUnidad] = useState("");
  const [destinationCoords, setDestinationCoords] = useState(null);
  const [arrivalRadius] = useState(100);
  const [piezaInfo, setPiezaInfo] = useState(null);
  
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

  const validateCoordinates = (lat, lng) => {
    if (lat === null || lng === null) return false;
    if (typeof lat !== 'number' || typeof lng !== 'number') return false;
    if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return false;
    return true;
  };

  const sanitizeInput = (input) => {
    if (typeof input !== 'string') return '';
    return input
      .trim()
      .replace(/[<>]/g, '')
      .substring(0, 200);
  };

  const handleStatusChange = (reportId, newStatus) => {
    updateReport(reportId, { 
      estatus: newStatus,
      etapaActual: newStatus
    });
  };

  const calcularDuracion = (fechaInicio, fechaFin = null) => {
    const inicio = new Date(fechaInicio);
    const fin = fechaFin ? new Date(fechaFin) : new Date();
    
    const diffMs = fin - inicio;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);
    
    if (diffDays > 0) {
      return `${diffDays}d ${diffHours % 24}h`;
    } else if (diffHours > 0) {
      return `${diffHours}h ${diffMins % 60}m`;
    } else {
      return `${diffMins}m`;
    }
  };

  const ReportDetails = ({ report }) => {
    const [newStatus, setNewStatus] = useState(report.estatus);
    
    return (
      <div className="report-details">
        <div className="details-grid">
          <div className="detail-section">
            <h4 className="detail-title">📋 Información del Servicio</h4>
            <div className="detail-row">
              <span className="detail-label">Institución:</span>
              <span className="detail-value">{report.institucion || "No especificada"}</span>
            </div>
            <div className="detail-row">
              <span className="detail-label">Ubicación:</span>
              <span className="detail-value">{report.ubicacionUnidad || "No especificada"}</span>
            </div>
            <div className="detail-row">
              <span className="detail-label">Tipo de Equipo:</span>
              <span className="detail-value">
                {EQUIPMENT_TYPES.find(e => e.value === report.tipoEquipo)?.label || "General"}
              </span>
            </div>
            <div className="detail-row">
              <span className="detail-label">Tipo de Servicio:</span>
              <span className="detail-value">
                {REPORT_TYPES.find(r => r.value === report.tipoReporte)?.label || "Instalación"}
              </span>
            </div>
          </div>
          
          <div className="detail-section">
            <h4 className="detail-title">📍 Información de Ubicación</h4>
            <div className="detail-row">
              <span className="detail-label">Destino:</span>
              <span className="detail-value">
                {report.latDestino && report.lngDestino 
                  ? `${report.latDestino.toFixed(6)}, ${report.lngDestino.toFixed(6)}`
                  : "No registrada"}
              </span>
            </div>
            <div className="detail-row">
              <span className="detail-label">Radio de llegada:</span>
              <span className="detail-value">{report.radioDestino || 100} m</span>
            </div>
            <div className="detail-row">
              <span className="detail-label">Ubicación inicio:</span>
              <span className="detail-value">
                {report.ubicacionInicio?.address || "No registrada"}
              </span>
            </div>
          </div>
          
          <div className="detail-section">
            <h4 className="detail-title">⏰ Información de Tiempo</h4>
            <div className="detail-row">
              <span className="detail-label">Fecha de Registro:</span>
              <span className="detail-value">{formatDateTime(report.fechaRegistro)}</span>
            </div>
            <div className="detail-row">
              <span className="detail-label">Fecha de Completado:</span>
              <span className="detail-value">
                {report.fechaCompletado ? formatDateTime(report.fechaCompletado) : "En proceso"}
              </span>
            </div>
            <div className="detail-row">
              <span className="detail-label">Duración:</span>
              <span className="detail-value">
                {calcularDuracion(report.fechaRegistro, report.fechaCompletado)}
              </span>
            </div>
          </div>
          
          {report.piezaInfo && (
            <div className="detail-section">
              <h4 className="detail-title">🔧 Información de Pieza Pendiente</h4>
              <div className="detail-row">
                <span className="detail-label">Código:</span>
                <span className="detail-value">{report.piezaInfo.codigo}</span>
              </div>
              <div className="detail-row">
                <span className="detail-label">Descripción:</span>
                <span className="detail-value">{report.piezaInfo.descripcion}</span>
              </div>
              <div className="detail-row">
                <span className="detail-label">Proveedor:</span>
                <span className="detail-value">{report.piezaInfo.proveedor}</span>
              </div>
              <div className="detail-row">
                <span className="detail-label">Fecha Estimada:</span>
                <span className="detail-value">{report.piezaInfo.fechaEstimada}</span>
              </div>
            </div>
          )}
          
          <div className="detail-section full-width">
            <h4 className="detail-title">⚙️ Cambiar Estado del Servicio</h4>
            <div className="status-change-container">
              <select
                value={newStatus}
                onChange={(e) => setNewStatus(e.target.value)}
                className="status-select"
              >
                {STATUS_OPTIONS.map(status => (
                  <option key={status.value} value={status.value}>
                    {status.label}
                  </option>
                ))}
              </select>
              <button
                type="button"
                className="button button-primary small"
                onClick={() => {
                  handleStatusChange(report.id, newStatus);
                  alert(`Estado cambiado a: ${STATUS_OPTIONS.find(s => s.value === newStatus)?.label}`);
                }}
                disabled={newStatus === report.estatus}
              >
                Actualizar Estado
              </button>
            </div>
            <small className="detail-note">
              <em>Nota: Esto es para pruebas. En producción, los estados cambian automáticamente.</em>
            </small>
          </div>
        </div>
      </div>
    );
  };

  const handleStartService = useCallback(async (initialStep = "en_ruta", destCoords = null) => {
    try {
      const safeInstitucion = sanitizeInput(institucion);
      const safeUbicacion = sanitizeInput(ubicacionUnidad);
      
      if (!safeInstitucion || !safeUbicacion) {
        alert("Por favor ingresa datos válidos para institución y ubicación");
        return;
      }
      
      let finalDestCoords = destCoords;
      
      if (!finalDestCoords && safeUbicacion.trim()) {
        const geocoded = await getCoordsFromAddress(safeUbicacion);
        if (geocoded) {
          finalDestCoords = { lat: geocoded.lat, lng: geocoded.lng };
        }
      }
      
      if (!finalDestCoords) {
        finalDestCoords = {
          lat: gpsPosition ? gpsPosition.lat + 0.01 : 19.4326,
          lng: gpsPosition ? gpsPosition.lng + 0.01 : -99.1332
        };
      }
      
      if (!validateCoordinates(finalDestCoords.lat, finalDestCoords.lng)) {
        alert("Coordenadas del destino no válidas");
        return;
      }
      
      setDestinationCoords(finalDestCoords);
      setReportStep(initialStep);
      
      const newReport = {
        id: `service-${Date.now()}`,
        nombre: `Servicio: ${safeInstitucion}`,
        institucion: safeInstitucion,
        ubicacionUnidad: safeUbicacion,
        usuario: authUser.username,
        fechaRegistro: new Date().toISOString(),
        tipoReporte: "instalacion",
        estatus: initialStep,
        tipoEquipo: "general",
        requiereGps: true,
        latDestino: finalDestCoords.lat,
        lngDestino: finalDestCoords.lng,
        radioDestino: arrivalRadius,
        etapaActual: initialStep,
        ubicacionInicio: gpsPosition ? {
          address: gpsPosition.address,
          lat: gpsPosition.lat,
          lng: gpsPosition.lng,
          timestamp: new Date().toISOString()
        } : null,
        piezaInfo: initialStep === "en_espera_pieza" ? piezaInfo : null,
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
      alert("Error al obtener ubicación. Usando ubicación simulada.");
      
      const simulatedCoords = {
        lat: gpsPosition ? gpsPosition.lat + 0.01 : 19.4326,
        lng: gpsPosition ? gpsPosition.lng + 0.01 : -99.1332
      };
      
      setDestinationCoords(simulatedCoords);
      setReportStep(initialStep);
    }
  }, [institucion, ubicacionUnidad, gpsPosition, authUser.username, arrivalRadius, addReport, piezaInfo]);

  const handleProceedToRoute = useCallback((infoPieza) => {
    setPiezaInfo(infoPieza);
    setReportStep("en_ruta");
    
    if (reports.length > 0) {
      const latestReport = reports[0];
      updateReport(latestReport.id, { 
        estatus: "en_ruta", 
        etapaActual: "en_ruta",
        piezaInfo: infoPieza
      });
    }
  }, [reports, updateReport]);

  const handleArrival = useCallback(() => {
    setReportStep("en_sitio");
    
    if (reports.length > 0) {
      const latestReport = reports[0];
      updateReport(latestReport.id, { 
        estatus: "en_sitio", 
        etapaActual: "en_sitio" 
      });
    }
  }, [reports, updateReport]);

  const handleRequestSignature = useCallback(() => {
    setReportStep("en_espera_firma");
    
    if (reports.length > 0) {
      const latestReport = reports[0];
      updateReport(latestReport.id, { 
        estatus: "en_espera_firma", 
        etapaActual: "en_espera_firma" 
      });
    }
  }, [reports, updateReport]);

  const handleCompleteWithSignature = useCallback((infoFirma) => {
    const latestReport = reports[0];
    if (latestReport) {
      updateReport(latestReport.id, { 
        estatus: "cerrado", 
        etapaActual: "cerrado",
        firmaInfo: infoFirma,
        fechaCompletado: new Date().toISOString()
      });
    }
    
    setReportStep("cerrado");
    stopGPSTracking();
  }, [reports, updateReport, stopGPSTracking]);

  const handleCancelService = useCallback(() => {
    if (window.confirm('¿Estás seguro de cancelar este servicio? Los datos no guardados se perderán.')) {
      setInstitucion("");
      setUbicacionUnidad("");
      setReportStep("inicial");
      setDestinationCoords(null);
      setPiezaInfo(null);
      stopGPSTracking();
    }
  }, [stopGPSTracking]);

  const handleRequestGPSPermission = useCallback(async () => {
    const success = await startGPSTracking();
    if (!success && !permissionRequested) {
      alert("Para habilitar GPS:\n1. Acepta el permiso cuando el navegador lo solicite\n2. Si no aparece, verifica ajustes de ubicación");
    }
  }, [startGPSTracking, permissionRequested]);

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
        
      case "en_espera_pieza":
        return (
          <EsperaPiezaForm
            institucion={institucion}
            ubicacionUnidad={ubicacionUnidad}
            onProceedToRoute={handleProceedToRoute}
            onCancel={handleCancelService}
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
                  
                  <div className="action-buttons">
                    <button
                      type="button"
                      className="button button-primary"
                      onClick={() => {
                        alert('Formulario de instalación abierto');
                      }}
                    >
                      Abrir Formulario
                    </button>
                    
                    <button
                      type="button"
                      className="button button-secondary"
                      onClick={handleRequestSignature}
                    >
                      Esperar Firma
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="card">
                <h2> En camino al sitio</h2>
                <p className="section-description">
                  Dirigiéndose a la ubicación del servicio.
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
                    <div className="preparation-title">Recomendaciones:</div>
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
        
      case "en_espera_firma":
        return (
          <EsperaFirmaForm
            institucion={institucion}
            ubicacionUnidad={ubicacionUnidad}
            onComplete={handleCompleteWithSignature}
            onCancel={() => setReportStep("en_sitio")}
          />
        );
        
      case "cerrado":
        return (
          <div className="card">
            <h2>Servicio Completado</h2>
            <p className="section-description">
              El servicio ha sido finalizado exitosamente.
            </p>
            
            <div className="completion-card">
              <div className="completion-icon">🎉</div>
              <div className="completion-title">¡Servicio Finalizado!</div>
              <div className="completion-message">
                El reporte para <strong>{institucion}</strong> ha sido registrado.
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
        return (
          <div className="card">
            <h2>Estado Desconocido</h2>
            <p className="section-description">
              El estado del servicio no es válido.
            </p>
            <button
              type="button"
              className="button button-primary"
              onClick={() => setReportStep("inicial")}
            >
              Volver al Inicio
            </button>
          </div>
        );
    }
  }, [reportStep, institucion, ubicacionUnidad, gpsPosition, gpsError, isMobile, destinationCoords, arrivalRadius, handleStartService, handleRequestGPSPermission, handleProceedToRoute, handleArrival, handleCancelService, handleRequestSignature, handleCompleteWithSignature]);

  const getAppTitle = useCallback(() => {
    switch(reportStep) {
      case "inicial": return "Alta de Servicio";
      case "en_espera_pieza": return "Espera de Pieza";
      case "en_ruta": return "En Ruta";
      case "en_sitio": return "En Sitio";
      case "en_espera_firma": return "Espera de Firma";
      case "cerrado": return "Servicio Completado";
      default: return "Panel de Reportes";
    }
  }, [reportStep]);

  const getAppSubtitle = useCallback(() => {
    switch(reportStep) {
      case "inicial": return "Complete los datos para iniciar un nuevo servicio";
      case "en_espera_pieza": return `Esperando pieza para: ${institucion}`;
      case "en_ruta": return `Dirigiéndose a: ${institucion}`;
      case "en_sitio": return `Realizando servicio en: ${ubicacionUnidad}`;
      case "en_espera_firma": return `Esperando firma para: ${institucion}`;
      case "cerrado": return "Servicio finalizado exitosamente";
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
          
          {reportStep !== "inicial" && reportStep !== "cerrado" && (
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
        
        {reportStep !== "en_sitio" && reportStep !== "en_espera_firma" && (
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
                      onChange={(e) => setSearchTerm(sanitizeInput(e.target.value))}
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
                      
                      {expandedId === report.id && <ReportDetails report={report} />}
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
    const savedUser = localStorage.getItem("auth");
    if (savedUser) {
      try {
        const user = JSON.parse(savedUser);
        if (user && user.username && user.role) {
          return user;
        }
      } catch (e) {
        console.error("Error parsing auth data:", e);
        localStorage.removeItem("auth");
      }
    }
    return null;
  });

  const handleLogin = (user) => {
    localStorage.setItem("auth", JSON.stringify(user));
    setAuthUser(user);
  };

  const handleLogout = () => {
    localStorage.removeItem("auth");
    setAuthUser(null);
  };

  if (!authUser) {
    return <LoginScreen onLogin={handleLogin} />;
  }

  return (
    <MainApp
      authUser={authUser}
      onLogout={handleLogout}
    />
  );
}

export default App;