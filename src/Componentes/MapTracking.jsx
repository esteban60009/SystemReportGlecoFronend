
import React, { useEffect, useRef, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, Circle, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Fix para los iconos de Leaflet
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

// Componente para actualizar el mapa
function MapUpdater({ center, zoom }) {
  const map = useMap();
  
  useEffect(() => {
    if (center) {
      map.setView(center, zoom);
    }
  }, [center, zoom, map]);
  
  return null;
}

const MapTracking = ({ 
  currentPosition, 
  destination, 
  arrivalRadius = 100,
  height = 400,
  showRoute = true 
}) => {
  const mapRef = useRef(null);
  const [zoom, setZoom] = useState(15);
  const [routePoints, setRoutePoints] = useState([]);

  // Iconos personalizados
  const currentIcon = new L.Icon({
    iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-green.png',
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
    iconSize: [25, 41],
    iconAnchor: [12, 41],
    popupAnchor: [1, -34],
    shadowSize: [41, 41]
  });

  const destinationIcon = new L.Icon({
    iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png',
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
    iconSize: [25, 41],
    iconAnchor: [12, 41],
    popupAnchor: [1, -34],
    shadowSize: [41, 41]
  });

  // Actualizar ruta cuando cambian las posiciones
  useEffect(() => {
    if (currentPosition && destination) {
      const newRoute = [
        [currentPosition.lat, currentPosition.lng],
        [destination.lat, destination.lng]
      ];
      setRoutePoints(newRoute);
      
      // Ajustar zoom para ver ambos puntos
      if (mapRef.current) {
        const bounds = L.latLngBounds(newRoute);
        mapRef.current.fitBounds(bounds, { padding: [50, 50] });
      }
    }
  }, [currentPosition, destination]);

  // Calcular distancia entre puntos
  const calculateDistance = () => {
    if (!currentPosition || !destination) return null;
    
    const R = 6371e3; // metros
    const φ1 = currentPosition.lat * Math.PI/180;
    const φ2 = destination.lat * Math.PI/180;
    const Δφ = (destination.lat - currentPosition.lat) * Math.PI/180;
    const Δλ = (destination.lng - currentPosition.lng) * Math.PI/180;
    
    const a = Math.sin(Δφ/2) * Math.sin(Δφ/2) +
              Math.cos(φ1) * Math.cos(φ2) *
              Math.sin(Δλ/2) * Math.sin(Δλ/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    
    return R * c; // distancia en metros
  };

  const distance = calculateDistance();

  if (!currentPosition) {
    return (
      <div className="map-container" style={{ height: `${height}px` }}>
        <div className="loading-map">
          <div className="spinner"></div>
          <p>Cargando mapa...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="map-tracking-container">
      {/* Información de distancia */}
      {distance && (
        <div className="distance-summary">
          <div className="distance-item">
            <span className="distance-label">Distancia:</span>
            <span className="distance-value">{(distance / 1000).toFixed(2)} km</span>
          </div>
          <div className="distance-item">
            <span className="distance-label">Tiempo estimado:</span>
            <span className="distance-value">
              {Math.max(1, Math.round(distance / (13.9 * 60)))} min
            </span>
          </div>
          <div className="distance-item">
            <span className="distance-label">Radio de llegada:</span>
            <span className="distance-value">{arrivalRadius} m</span>
          </div>
        </div>
      )}

      {/* Mapa */}
      <div className="map-container" style={{ height: `${height}px` }}>
        <MapContainer
          center={[currentPosition.lat, currentPosition.lng]}
          zoom={zoom}
          style={{ height: '100%', width: '100%' }}
          whenCreated={mapInstance => { mapRef.current = mapInstance; }}
        >
          <MapUpdater 
            center={[currentPosition.lat, currentPosition.lng]} 
            zoom={zoom} 
          />
          
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          
          {/* Marcador de posición actual */}
          <Marker 
            position={[currentPosition.lat, currentPosition.lng]} 
            icon={currentIcon}
          >
            <Popup>
              <strong>Tu ubicación actual</strong><br />
              {currentPosition.address || 'Posición actual'}
              {currentPosition.accuracy && (
                <><br /><small>Precisión: ±{currentPosition.accuracy.toFixed(0)}m</small></>
              )}
            </Popup>
          </Marker>

          {/* Marcador de destino */}
          {destination && (
            <>
              <Marker 
                position={[destination.lat, destination.lng]} 
                icon={destinationIcon}
              >
                <Popup>
                  <strong>Destino del servicio</strong><br />
                  {destination.address || 'Destino'}
                </Popup>
              </Marker>

              {/* Círculo de radio de llegada */}
              <Circle
                center={[destination.lat, destination.lng]}
                radius={arrivalRadius}
                pathOptions={{ 
                  color: '#3b82f6', 
                  fillColor: '#3b82f6',
                  fillOpacity: 0.1,
                  weight: 2
                }}
              />

              {/* Línea de ruta */}
              {showRoute && routePoints.length > 0 && (
                <Polyline
                  pathOptions={{ 
                    color: '#ef4444', 
                    weight: 4, 
                    opacity: 0.7,
                    dashArray: '10, 10'
                  }}
                  positions={routePoints}
                />
              )}
            </>
          )}
        </MapContainer>
      </div>

      {/* Leyenda del mapa */}
      <div className="map-legend">
        <div className="legend-item">
          <div className="legend-color" style={{ background: '#22c55e' }}></div>
          <span>Tu ubicación</span>
        </div>
        <div className="legend-item">
          <div className="legend-color" style={{ background: '#ef4444' }}></div>
          <span>Destino</span>
        </div>
        <div className="legend-item">
          <div className="legend-color" style={{ 
            background: 'transparent',
            border: '2px solid #3b82f6'
          }}></div>
          <span>Radio de llegada ({arrivalRadius}m)</span>
        </div>
      </div>
    </div>
  );
};

export default MapTracking;