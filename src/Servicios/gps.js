export class GPSService {
  constructor() {
    this.watchId = null;
    this.listeners = new Set();
    this.currentPosition = null;
    this.positionHistory = [];
    this.maxHistory = 100;
  }

  addListener(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  notifyListeners(position) {
    this.listeners.forEach(listener => listener(position));
  }

  startTracking(options = {}) {
    if (!navigator.geolocation) {
      throw new Error('Geolocalización no soportada');
    }

    const defaultOptions = {
      enableHighAccuracy: true,
      timeout: 15000,
      maximumAge: 0,
      distanceFilter: 10 // metros
    };

    const mergedOptions = { ...defaultOptions, ...options };

    return new Promise((resolve, reject) => {
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          this.currentPosition = await this.processPosition(position);
          resolve(this.currentPosition);
          
          // Iniciar seguimiento continuo
          this.watchId = navigator.geolocation.watchPosition(
            async (pos) => {
              const processedPos = await this.processPosition(pos);
              this.updatePosition(processedPos);
            },
            (error) => {
              this.notifyListeners({ error: this.getErrorMessage(error) });
            },
            mergedOptions
          );
        },
        (error) => {
          reject(new Error(this.getErrorMessage(error)));
        },
        mergedOptions
      );
    });
  }

  stopTracking() {
    if (this.watchId !== null) {
      navigator.geolocation.clearWatch(this.watchId);
      this.watchId = null;
    }
  }

  async processPosition(position) {
    const processed = {
      lat: position.coords.latitude,
      lng: position.coords.longitude,
      accuracy: position.coords.accuracy,
      altitude: position.coords.altitude,
      altitudeAccuracy: position.coords.altitudeAccuracy,
      heading: position.coords.heading,
      speed: position.coords.speed,
      timestamp: position.timestamp,
      address: null,
      isMoving: this.calculateMovement(position)
    };

    return processed;
  }

  async updatePosition(position) {
    this.currentPosition = position;
    this.positionHistory.push({
      ...position,
      timestamp: new Date().toISOString()
    });

    // Mantener historial limitado
    if (this.positionHistory.length > this.maxHistory) {
      this.positionHistory = this.positionHistory.slice(-this.maxHistory);
    }

    this.notifyListeners(position);
  }

  calculateMovement(newPosition) {
    if (!this.currentPosition) return false;
    
    const prevPos = this.currentPosition;
    const distance = this.calculateDistance(prevPos, newPosition);
    const timeDiff = (newPosition.timestamp - prevPos.timestamp) / 1000;
    
    if (timeDiff === 0) return false;
    
    const speed = distance / timeDiff; // m/s
    
    // Considerar movimiento si velocidad > 0.5 m/s (~1.8 km/h)
    return speed > 0.5;
  }

  calculateDistance(pos1, pos2) {
    const R = 6371e3; // metros
    const φ1 = pos1.lat * Math.PI / 180;
    const φ2 = pos2.lat * Math.PI / 180;
    const Δφ = (pos2.lat - pos1.lat) * Math.PI / 180;
    const Δλ = (pos2.lng - pos1.lng) * Math.PI / 180;

    const a = Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
              Math.cos(φ1) * Math.cos(φ2) *
              Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    return R * c;
  }

  getErrorMessage(error) {
    switch (error.code) {
      case error.PERMISSION_DENIED:
        return "Permiso de ubicación denegado. Por favor habilita la ubicación en tu navegador.";
      case error.POSITION_UNAVAILABLE:
        return "Información de ubicación no disponible.";
      case error.TIMEOUT:
        return "Tiempo de espera agotado al obtener la ubicación.";
      default:
        return "Error desconocido al obtener la ubicación.";
    }
  }

  getHistory() {
    return [...this.positionHistory];
  }

  getCurrentPosition() {
    return this.currentPosition;
  }

  clearHistory() {
    this.positionHistory = [];
  }
}

export const gpsService = new GPSService();