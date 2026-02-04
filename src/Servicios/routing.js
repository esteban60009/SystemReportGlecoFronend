// src/Servicios/routing.js - VERSIÓN CORREGIDA
import { googleMapsService } from './googleMaps';
import { haversineDistanceMeters } from '../constants';

export class RoutingService {
  // Método principal para obtener la mejor ruta
  async getBestRoute(start, end, mode = 'driving') {
    try {
      // Primero intentar con Google Maps
      const googleRoute = await this.getRouteFromGoogleMaps(start, end, mode);
      
      if (googleRoute && googleRoute.hasRealRoute) {
        return googleRoute;
      }
      
      // Fallback a cálculo simple
      return this.calculateFallbackRoute(start, end, mode);
      
    } catch (error) {
      console.error("Error en getBestRoute:", error);
      return this.calculateFallbackRoute(start, end, mode);
    }
  }

  // Usar Google Maps como fuente principal
  async getRouteFromGoogleMaps(start, end, mode = 'driving') {
    try {
      const directions = await googleMapsService.getDirections(start, end, mode);
      
      if (directions && directions.polyline) {
        // Decodificar polyline para obtener coordenadas
        const coordinates = googleMapsService.decodePolyline(directions.polyline);
        
        return {
          distance: directions.distance,
          duration: directions.duration,
          distanceText: directions.distanceText,
          durationText: directions.durationText,
          coordinates,
          steps: directions.steps,
          bounds: directions.bounds,
          polyline: directions.polyline,
          source: 'google_maps',
          confidence: 'high',
          hasRealRoute: true
        };
      }
      
      return null;
    } catch (error) {
      console.error("Error obteniendo ruta de Google Maps:", error);
      return null;
    }
  }

  // Ruta de respaldo (línea recta)
  calculateFallbackRoute(start, end, mode = 'driving') {
    const distance = haversineDistanceMeters(start.lat, start.lng, end.lat, end.lng);
    
    if (distance === Infinity || isNaN(distance)) {
      // Distancia mínima si no se puede calcular
      return {
        distance: 1000,
        duration: 120,
        coordinates: [
          [start.lat, start.lng],
          [end.lat, end.lng]
        ],
        source: 'fallback',
        confidence: 'low',
        hasRealRoute: false,
        distanceText: '1.0 km',
        durationText: '2 min'
      };
    }
    
    // Velocidades según modo
    const speeds = {
      walking: 1.4,
      cycling: 4.2,
      driving: 13.9
    };
    
    const speed = speeds[mode] || speeds.driving;
    const duration = distance / speed;
    
    return {
      distance,
      duration,
      coordinates: [
        [start.lat, start.lng],
        [end.lat, end.lng]
      ],
      source: 'fallback',
      confidence: 'low',
      hasRealRoute: false,
      distanceText: distance >= 1000 ? `${(distance / 1000).toFixed(1)} km` : `${Math.round(distance)} m`,
      durationText: `${Math.max(1, Math.round(duration / 60))} min`
    };
  }

  // Calcular ETA
  calculateETA(distance, transportMode = 'driving') {
    const speeds = {
      walking: 1.4,
      cycling: 4.2,
      driving: 13.9,
      car: 13.9
    };
    
    const speed = speeds[transportMode] || speeds.driving;
    const seconds = distance / speed;
    
    return {
      seconds,
      minutes: Math.ceil(seconds / 60),
      hours: seconds / 3600,
      transportMode
    };
  }

  // Verificar si está dentro del radio
  isWithinRadius(currentPos, destination, radius = 100) {
    if (!currentPos || !destination) return false;
    
    const distance = haversineDistanceMeters(
      currentPos.lat,
      currentPos.lng,
      destination.lat,
      destination.lng
    );
    
    return distance <= radius;
  }

  // Calcular distancia total de una ruta
  calculateRouteDistance(coordinates) {
    if (!coordinates || coordinates.length < 2) return 0;
    
    let totalDistance = 0;
    for (let i = 0; i < coordinates.length - 1; i++) {
      const dist = haversineDistanceMeters(
        coordinates[i][0],
        coordinates[i][1],
        coordinates[i + 1][0],
        coordinates[i + 1][1]
      );
      totalDistance += dist;
    }
    
    return totalDistance;
  }
}

// Instancia exportada
export const routingService = new RoutingService();