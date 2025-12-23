import React, { useEffect, useRef, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, Circle } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Fix for default icons in Leaflet
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

const MapView = ({ 
  currentPosition, 
  destination, 
  route, 
  arrivalRadius = 100,
  height = 400 
}) => {
  const mapRef = useRef(null);
  const [zoom, setZoom] = useState(15);

  // Custom icons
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

  // Center map when positions change
  useEffect(() => {
    if (mapRef.current && currentPosition) {
      const map = mapRef.current;
      map.setView([currentPosition.lat, currentPosition.lng], zoom);
    }
  }, [currentPosition, zoom]);

  // Fit bounds when route is available
  useEffect(() => {
    if (mapRef.current && currentPosition && destination) {
      const map = mapRef.current;
      const bounds = L.latLngBounds(
        [currentPosition.lat, currentPosition.lng],
        [destination.lat, destination.lng]
      );
      map.fitBounds(bounds, { padding: [50, 50] });
    }
  }, [currentPosition, destination]);

  if (!currentPosition) {
    return (
      <div className="map-container" style={{ height: `${height}px` }}>
        <div className="loading">Cargando mapa...</div>
      </div>
    );
  }

  const linePoints = currentPosition && destination 
    ? [[currentPosition.lat, currentPosition.lng], [destination.lat, destination.lng]]
    : [];

  return (
    <div className="map-container" style={{ height: `${height}px` }}>
      <MapContainer
        center={[currentPosition.lat, currentPosition.lng]}
        zoom={zoom}
        style={{ height: '100%', width: '100%' }}
        whenCreated={mapInstance => { mapRef.current = mapInstance; }}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        
        {/* Current position marker */}
        <Marker 
          position={[currentPosition.lat, currentPosition.lng]} 
          icon={currentIcon}
        >
          <Popup>
            <strong>Tu ubicación actual</strong><br />
            {currentPosition.address || 'Posición actual'}
          </Popup>
        </Marker>

        {/* Destination marker */}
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

            {/* Arrival radius circle */}
            <Circle
              center={[destination.lat, destination.lng]}
              radius={arrivalRadius}
              pathOptions={{ color: 'blue', fillColor: '#3388ff', fillOpacity: 0.1 }}
            />

            {/* Route line */}
            <Polyline
              pathOptions={{ color: '#f97316', weight: 4, opacity: 0.7 }}
              positions={linePoints}
            />
          </>
        )}

        {/* Route history if available */}
        {route && route.length > 1 && (
          <Polyline
            pathOptions={{ color: '#22c55e', weight: 2, opacity: 0.5 }}
            positions={route.map(point => [point.lat, point.lng])}
          />
        )}
      </MapContainer>
    </div>
  );
};

export default MapView;