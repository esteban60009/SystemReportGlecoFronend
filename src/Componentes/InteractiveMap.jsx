// src/Componentes/InteractiveMap.jsx - Mapa interactivo similar al ejemplo
import React, { useEffect, useRef, useState } from 'react';
import './InteractiveMap.css';

const InteractiveMap = ({ 
  currentPosition, 
  destination,
  arrivalRadius = 100,
  height = 400,
  onMapReady,
  showRoute = true
}) => {
  const mapRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markersRef = useRef([]);
  const polylinesRef = useRef([]);
  const [mapLoaded, setMapLoaded] = useState(false);
  const [distance, setDistance] = useState(null);
  const [duration, setDuration] = useState(null);
  const [routeInfo, setRouteInfo] = useState(null);

  // Inicializar mapa
  useEffect(() => {
    const initMap = () => {
      if (!window.google || !window.google.maps) {
        console.warn('Google Maps no está disponible');
        return;
      }

      const center = currentPosition ? 
        { lat: currentPosition.lat, lng: currentPosition.lng } : 
        { lat: 32.6633, lng: -115.4678 }; // Mexicali por defecto

      const mapOptions = {
        center: center,
        zoom: 15,
        mapTypeControl: false,
        streetViewControl: false,
        fullscreenControl: true,
        zoomControl: true,
        styles: [
          {
            "elementType": "geometry",
            "stylers": [{ "color": "#f5f5f5" }]
          },
          {
            "elementType": "labels.icon",
            "stylers": [{ "visibility": "off" }]
          }
        ]
      };

      mapInstanceRef.current = new google.maps.Map(mapRef.current, mapOptions);
      setMapLoaded(true);

      if (onMapReady) {
        onMapReady(mapInstanceRef.current);
      }
    };

    if (!mapInstanceRef.current) {
      // Cargar Google Maps API si no está disponible
      if (!window.google) {
        const script = document.createElement('script');
        script.src = `https://maps.googleapis.com/maps/api/js?key=${process.env.REACT_APP_GOOGLE_MAPS_API_KEY || ''}&libraries=places,geometry`;
        script.async = true;
        script.defer = true;
        script.onload = initMap;
        document.head.appendChild(script);
      } else {
        initMap();
      }
    }

    return () => {
      // Limpiar marcadores y polilíneas
      markersRef.current.forEach(marker => marker.setMap(null));
      polylinesRef.current.forEach(polyline => polyline.setMap(null));
    };
  }, [currentPosition, onMapReady]);

  // Actualizar mapa cuando cambian las posiciones
  useEffect(() => {
    if (!mapInstanceRef.current || !mapLoaded) return;

    // Limpiar marcadores y polilíneas anteriores
    markersRef.current.forEach(marker => marker.setMap(null));
    polylinesRef.current.forEach(polyline => polyline.setMap(null));
    markersRef.current = [];
    polylinesRef.current = [];

    // Crear marcador de posición actual
    if (currentPosition) {
      const currentMarker = new google.maps.Marker({
        position: { lat: currentPosition.lat, lng: currentPosition.lng },
        map: mapInstanceRef.current,
        title: 'Tu ubicación actual',
        icon: {
          path: google.maps.SymbolPath.CIRCLE,
          fillColor: '#34D399',
          fillOpacity: 1,
          strokeColor: '#059669',
          strokeWeight: 2,
          scale: 8
        }
      });
      markersRef.current.push(currentMarker);

      // Crear marcador de destino si existe
      if (destination) {
        const destMarker = new google.maps.Marker({
          position: { lat: destination.lat, lng: destination.lng },
          map: mapInstanceRef.current,
          title: destination.address || 'Destino',
          icon: {
            path: google.maps.SymbolPath.CIRCLE,
            fillColor: '#EF4444',
            fillOpacity: 1,
            strokeColor: '#DC2626',
            strokeWeight: 2,
            scale: 8
          }
        });
        markersRef.current.push(destMarker);

        // Crear círculo de radio de llegada
        const arrivalCircle = new google.maps.Circle({
          strokeColor: '#3B82F6',
          strokeOpacity: 0.3,
          strokeWeight: 2,
          fillColor: '#3B82F6',
          fillOpacity: 0.1,
          map: mapInstanceRef.current,
          center: { lat: destination.lat, lng: destination.lng },
          radius: arrivalRadius
        });

        // Calcular ruta si showRoute es true
        if (showRoute) {
          calculateRoute(currentPosition, destination);
        }

        // Ajustar mapa para mostrar ambos puntos
        const bounds = new google.maps.LatLngBounds();
        bounds.extend(new google.maps.LatLng(currentPosition.lat, currentPosition.lng));
        bounds.extend(new google.maps.LatLng(destination.lat, destination.lng));
        mapInstanceRef.current.fitBounds(bounds, { padding: 50 });
      } else {
        // Centrar en posición actual si no hay destino
        mapInstanceRef.current.setCenter({ lat: currentPosition.lat, lng: currentPosition.lng });
        mapInstanceRef.current.setZoom(15);
      }
    }
  }, [currentPosition, destination, mapLoaded, showRoute, arrivalRadius]);

  const calculateRoute = (origin, dest) => {
    if (!window.google || !window.google.maps || !mapInstanceRef.current) return;

    const directionsService = new google.maps.DirectionsService();
    const directionsRenderer = new google.maps.DirectionsRenderer({
      map: mapInstanceRef.current,
      suppressMarkers: true,
      polylineOptions: {
        strokeColor: '#3B82F6',
        strokeOpacity: 0.8,
        strokeWeight: 5
      }
    });

    const request = {
      origin: { lat: origin.lat, lng: origin.lng },
      destination: { lat: dest.lat, lng: dest.lng },
      travelMode: google.maps.TravelMode.DRIVING,
      unitSystem: google.maps.UnitSystem.METRIC
    };

    directionsService.route(request, (result, status) => {
      if (status === 'OK') {
        directionsRenderer.setDirections(result);
        
        // Obtener información de la ruta
        const route = result.routes[0];
        const leg = route.legs[0];
        
        setDistance(leg.distance);
        setDuration(leg.duration);
        setRouteInfo({
          distance: leg.distance.text,
          duration: leg.duration.text,
          steps: leg.steps
        });

        // Guardar el renderizador para limpiarlo después
        polylinesRef.current.push(directionsRenderer);
      } else {
        console.warn('No se pudo calcular la ruta:', status);
        // Dibujar línea recta como fallback
        drawFallbackRoute(origin, dest);
      }
    });
  };

  const drawFallbackRoute = (origin, dest) => {
    const fallbackRoute = new google.maps.Polyline({
      path: [
        { lat: origin.lat, lng: origin.lng },
        { lat: dest.lat, lng: dest.lng }
      ],
      geodesic: true,
      strokeColor: '#3B82F6',
      strokeOpacity: 0.5,
      strokeWeight: 3,
      map: mapInstanceRef.current
    });

    polylinesRef.current.push(fallbackRoute);

    // Calcular distancia aproximada
    const distanceMeters = google.maps.geometry.spherical.computeDistanceBetween(
      new google.maps.LatLng(origin.lat, origin.lng),
      new google.maps.LatLng(dest.lat, dest.lng)
    );

    const distanceText = distanceMeters >= 1000 ? 
      `${(distanceMeters / 1000).toFixed(1)} km` : 
      `${Math.round(distanceMeters)} m`;

    // Calcular duración aproximada (suponiendo 50 km/h)
    const durationSeconds = distanceMeters / (50 * 1000 / 3600);
    const durationText = `${Math.max(1, Math.round(durationSeconds / 60))} min`;

    setRouteInfo({
      distance: distanceText,
      duration: durationText,
      steps: []
    });
  };

  return (
    <div className="interactive-map-container">
      {/* Información de ruta */}
      {routeInfo && (
        <div className="route-info-card">
          <div className="route-info-header">
            <h3>Información de Ruta</h3>
          </div>
          <div className="route-info-content">
            <div className="route-metric">
              <div className="metric-label">Distancia</div>
              <div className="metric-value">{routeInfo.distance}</div>
            </div>
            <div className="route-metric">
              <div className="metric-label">Tiempo estimado</div>
              <div className="metric-value">{routeInfo.duration}</div>
            </div>
            <div className="route-metric">
              <div className="metric-label">Radio de llegada</div>
              <div className="metric-value">{arrivalRadius} m</div>
            </div>
          </div>
        </div>
      )}

      {/* Contenedor del mapa */}
      <div 
        ref={mapRef} 
        className="interactive-map" 
        style={{ height: `${height}px` }}
      />
      
      {/* Leyenda del mapa */}
      <div className="map-legend">
        <div className="legend-item">
          <div className="legend-dot" style={{ backgroundColor: '#34D399' }}></div>
          <span>Tu ubicación</span>
        </div>
        <div className="legend-item">
          <div className="legend-dot" style={{ backgroundColor: '#EF4444' }}></div>
          <span>Destino</span>
        </div>
        <div className="legend-item">
          <div className="legend-circle" style={{ borderColor: '#3B82F6' }}></div>
          <span>Radio de llegada</span>
        </div>
        <div className="legend-item">
          <div className="legend-line" style={{ backgroundColor: '#3B82F6' }}></div>
          <span>Ruta</span>
        </div>
      </div>

      {/* Indicador de carga */}
      {!mapLoaded && (
        <div className="map-loading">
          <div className="loading-spinner"></div>
          <p>Cargando mapa...</p>
        </div>
      )}
    </div>
  );
};

export default InteractiveMap;