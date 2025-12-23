import React, { useState, useEffect } from 'react';
import { gpsService } from '../services/gps';
import { mapsService } from '../services/maps';
import { geocodingService } from '../services/geocoding';
import MapView from './MapView';

const RealTimeTracking = ({ 
  destination, 
  arrivalRadius = 100,
  onArrival,
  onPositionUpdate 
}) => {
  const [currentPosition, setCurrentPosition] = useState(null);
  const [tracking, setTracking] = useState(false);
  const [error, setError] = useState('');
  const [eta, setEta] = useState(null);
  const [distance, setDistance] = useState(null);
  const [routeHistory, setRouteHistory] = useState([]);

  useEffect(() => {
    const removeListener = gpsService.addListener((position) => {
      if (position.error) {
        setError(position.error);
        return;
      }
      
      setCurrentPosition(position);
      setError('');
      
      if (onPositionUpdate) {
        onPositionUpdate(position);
      }
      
      // Actualizar historial de ruta
      if (position.lat && position.lng) {
        setRouteHistory(prev => [...prev.slice(-50), position]);
      }
    });

    return () => {
      removeListener();
      gpsService.stopTracking();
    };
  }, [onPositionUpdate]);

  useEffect(() => {
    if (currentPosition && destination) {
      // Calcular distancia
      const dist = mapsService.calculateDistance(currentPosition, destination);
      setDistance(dist);
      
      // Calcular ETA
      const etaInfo = mapsService.calculateETA(currentPosition, destination);
      setEta(etaInfo);
      
      // Verificar si llegó al destino
      if (dist <= arrivalRadius && tracking) {
        onArrival?.();
      }
    }
  }, [currentPosition, destination, arrivalRadius, tracking, onArrival]);

  const startTracking = async () => {
    try {
      setError('');
      setTracking(true);
      await gpsService.startTracking({
        enableHighAccuracy: true,
        distanceFilter: 10
      });
    } catch (err) {
      setError(err.message);
      setTracking(false);
    }
  };

  const stopTracking = () => {
    gpsService.stopTracking();
    setTracking(false);
  };

  const formatTime = (seconds) => {
    if (!seconds) return 'Calculando...';
    
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    
    if (hours > 0) {
      return `${hours}h ${minutes}m`;
    }
    return `${minutes} min`;
  };

  if (!tracking) {
    return (
      <div className="card">
        <h3>🚀 Iniciar Seguimiento GPS</h3>
        <p className="section-description">
          Activa el seguimiento en tiempo real para monitorear tu ubicación durante el servicio.
        </p>
        
        <div style={{ textAlign: 'center', padding: '2rem' }}>
          <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>📍</div>
          <p style={{ marginBottom: '1.5rem', color: '#9ca3af' }}>
            El seguimiento GPS permite trazabilidad completa del servicio
          </p>
          
          <button
            className="button button-primary"
            onClick={startTracking}
            disabled={!destination}
          >
            {destination ? 'Iniciar Seguimiento' : 'Configura un destino primero'}
          </button>
          
          {!destination && (
            <p style={{ marginTop: '1rem', color: '#fbbf24', fontSize: '0.875rem' }}>
              Define un destino para iniciar el seguimiento
            </p>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <div>
          <h3>📍 Seguimiento en Tiempo Real</h3>
          <p className="section-description">Monitoreando tu ubicación actual</p>
        </div>
        <button
          className="button button-ghost small"
          onClick={stopTracking}
        >
          Detener Seguimiento
        </button>
      </div>

      {error && (
        <div className="error-message" style={{ marginBottom: '1rem' }}>
          {error}
        </div>
      )}

      {/* Mapa en tiempo real */}
      <MapView
        currentPosition={currentPosition}
        destination={destination}
        route={routeHistory}
        arrivalRadius={arrivalRadius}
        height={300}
      />

      {/* Panel de información */}
      <div className="dashboard-grid" style={{ marginTop: '1.5rem' }}>
        <div className="dashboard-card">
          <h4>📍 Ubicación Actual</h4>
          <p style={{ fontSize: '0.875rem', marginTop: '0.5rem' }}>
            {currentPosition?.address || 'Obteniendo dirección...'}
          </p>
          {currentPosition && (
            <p style={{ fontSize: '0.75rem', color: '#9ca3af', marginTop: '0.25rem' }}>
              Precisión: ±{currentPosition.accuracy?.toFixed(1) || '?'} m
            </p>
          )}
        </div>

        <div className="dashboard-card">
          <h4>📏 Distancia al Destino</h4>
          <div className="dashboard-stat">
            {distance ? `${(distance / 1000).toFixed(2)} km` : '--'}
          </div>
          <p className="dashboard-stat-label">
            {distance && distance <= arrivalRadius 
              ? '¡Has llegado al destino!' 
              : 'Distancia restante'}
          </p>
        </div>

        <div className="dashboard-card">
          <h4>⏱️ Tiempo Estimado</h4>
          <div className="dashboard-stat">
            {eta ? formatTime(eta.seconds) : '--'}
          </div>
          <p className="dashboard-stat-label">
            {eta ? `Modo: ${eta.transportMode}` : 'Calculando...'}
          </p>
        </div>
      </div>

      {/* Barra de progreso */}
      {distance && (
        <div style={{ marginTop: '1.5rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
            <span style={{ fontSize: '0.875rem' }}>Progreso del recorrido</span>
            <span style={{ fontSize: '0.875rem', color: '#fbbf24' }}>
              {Math.min(100, Math.round((distance / arrivalRadius) * 100))}%
            </span>
          </div>
          <div className="progress-bar">
            <div 
              className="progress-fill" 
              style={{ 
                width: `${Math.min(100, (distance / arrivalRadius) * 100)}%`,
                background: distance <= arrivalRadius 
                  ? 'linear-gradient(90deg, #22c55e 0%, #16a34a 100%)'
                  : 'linear-gradient(90deg, #f97316 0%, #ea580c 100%)'
              }}
            />
          </div>
        </div>  
      )}
    </div>
  );
};

export default RealTimeTracking;