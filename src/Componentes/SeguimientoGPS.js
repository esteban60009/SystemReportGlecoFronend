import React, { useState, useEffect, useMemo } from "react";
import ProgressSteps from "./ProgressSteps";
import InteractiveMap from "./InteractiveMap";
import { STATUS_OPTIONS, haversineDistanceMeters } from "../constants";
import { getDistanceAndDuration } from "../utils";

function SeguimientoGPS({ 
  reportStep, 
  gpsPosition, 
  destinationCoords, 
  arrivalRadius,
  institucion,
  ubicacionUnidad,
  onArrival,
  onCancel,
  isMobile,
  isTracking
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
        <div className="distance-info-card">
          <div className="distance-title">
            <span className="distance-icon">📍</span>
            SEGUIMIENTO EN TIEMPO REAL
          </div>
          
          <div className="distance-metrics">
            <div className="metric-item">
              <div className="metric-value">{(distance / 1000).toFixed(1)} km</div>
              <div className="metric-label">Distancia</div>
            </div>
            
            <div className="metric-item">
              <div className="metric-value">{eta} min</div>
              <div className="metric-label">Tiempo estimado</div>
            </div>
            
            <div className="metric-item">
              <div className="metric-value">{arrivalRadius} m</div>
              <div className="metric-label">Radio de llegada</div>
            </div>
          </div>
          
          <div className="distance-note">
            <small>
              {calculationType === 'GOOGLE_MAPS' 
                ? "Cálculo con Google Maps" 
                : calculationType === 'ESTIMADO' 
                ? "Cálculo estimado (línea recta)" 
                : "Cálculo basado en ruta real"}
            </small>
          </div>
          
          {distance <= arrivalRadius && reportStep === "en_ruta" ? (
            <div className="arrival-message success">
              <div className="arrival-icon">✅</div>
              <div className="arrival-content">
                <div className="arrival-title">¡Has llegado al sitio!</div>
                <div className="arrival-subtitle">Cambiando automáticamente a "En Sitio"</div>
              </div>
            </div>
          ) : (
            <div className="distance-notice">
              Cambiará a "En sitio" cuando estés a {arrivalRadius}m del destino
            </div>
          )}
        </div>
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
          <h2>Seguimiento del Servicio</h2>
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
                <div className="gps-title">Ubicación Actual</div>
                <div className="gps-subtitle">Seguimiento en tiempo real</div>
              </div>
              {gpsPosition && (
                <div className="gps-active-badge status-badge status-en_ruta">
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

export default SeguimientoGPS;