import { haversineDistanceMeters } from '../constants';

export class MapsService {
  static calculateETA(currentPos, destination, transportMode = 'driving') {
    if (!currentPos || !destination) return null;
    
    const distance = haversineDistanceMeters(
      currentPos.lat,
      currentPos.lng,
      destination.lat,
      destination.lng
    );
    
    const speeds = {
      walking: 1.4, // m/s (5 km/h)
      cycling: 4.2, // m/s (15 km/h)
      driving: 13.9, // m/s (50 km/h)
      car: 13.9 // alias for driving
    };
    
    const speed = speeds[transportMode] || speeds.driving;
    const seconds = distance / speed;
    
    return {
      distance,
      seconds,
      minutes: Math.ceil(seconds / 60),
      hours: seconds / 3600,
      transportMode
    };
  }

  static calculateRoute(points) {
    if (!points || points.length < 2) return null;
    
    let totalDistance = 0;
    const segments = [];
    
    for (let i = 0; i < points.length - 1; i++) {
      const distance = haversineDistanceMeters(
        points[i].lat,
        points[i].lng,
        points[i + 1].lat,
        points[i + 1].lng
      );
      totalDistance += distance;
      segments.push({
        from: points[i],
        to: points[i + 1],
        distance
      });
    }
    
    return {
      totalDistance,
      segments,
      points
    };
  }

  static isWithinRadius(currentPos, destination, radius = 100) {
    if (!currentPos || !destination) return false;
    
    const distance = haversineDistanceMeters(
      currentPos.lat,
      currentPos.lng,
      destination.lat,
      destination.lng
    );
    
    return distance <= radius;
  }

  static getBearing(start, end) {
    const startLat = this.toRad(start.lat);
    const startLng = this.toRad(start.lng);
    const endLat = this.toRad(end.lat);
    const endLng = this.toRad(end.lng);
    
    const y = Math.sin(endLng - startLng) * Math.cos(endLat);
    const x = Math.cos(startLat) * Math.sin(endLat) -
      Math.sin(startLat) * Math.cos(endLat) * Math.cos(endLng - startLng);
    
    let bearing = Math.atan2(y, x);
    bearing = this.toDeg(bearing);
    bearing = (bearing + 360) % 360;
    
    return bearing;
  }

  static toRad(deg) {
    return deg * Math.PI / 180;
  }

  static toDeg(rad) {
    return rad * 180 / Math.PI;
  }

  static getCompassDirection(bearing) {
    const directions = [
      'N', 'NNE', 'NE', 'ENE',
      'E', 'ESE', 'SE', 'SSE',
      'S', 'SSO', 'SO', 'OSO',
      'O', 'ONO', 'NO', 'NNO'
    ];
    
    const index = Math.round(bearing / 22.5) % 16;
    return directions[index];
  }
}

export const mapsService = new MapsService();