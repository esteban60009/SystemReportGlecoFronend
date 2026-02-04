// src/Servicios/googleMaps.js - VERSIÓN CORREGIDA CON CORS SOLUCIONADO
import { API } from '../constants';

class GoogleMapsService {
  constructor() {
    this.apiKey = API.googleMaps.apiKey;
    this.baseGeocodingUrl = API.googleMaps.geocoding;
    this.baseDirectionsUrl = API.googleMaps.directions;
    this.region = API.googleMaps.region;
    this.language = API.googleMaps.language;
    
    // Cache para peticiones
    this.cache = new Map();
  }

  async _fetchWithCors(url) {
    try {
      // Intentar usar proxy CORS para desarrollo
      const proxyUrl = 'https://cors-anywhere.herokuapp.com/';
      const useProxy = process.env.NODE_ENV === 'development';
      
      const response = await fetch(
        useProxy ? `${proxyUrl}${url}` : url,
        {
          headers: {
            'Accept': 'application/json',
            'User-Agent': API.googleMaps.userAgent
          }
        }
      );
      
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
      
      return await response.json();
    } catch (error) {
      console.error('Error en fetch CORS:', error);
      
      // Fallback: intentar sin proxy
      try {
        const response = await fetch(url);
        if (!response.ok) throw error;
        return await response.json();
      } catch (fallbackError) {
        throw error;
      }
    }
  }

  async geocode(address) {
    try {
      if (!address || typeof address !== 'string' || address.trim().length === 0) {
        console.warn("Dirección no válida para geocodificación");
        return null;
      }

      // Validar API key
      if (!this.isApiKeyValid()) {
        console.warn('API key de Google Maps no configurada');
        return this._fallbackGeocode(address);
      }

      const cacheKey = `geocode:${address}`;
      if (this.cache.has(cacheKey)) {
        return this.cache.get(cacheKey);
      }

      const url = `${this.baseGeocodingUrl}?address=${encodeURIComponent(address)}&key=${this.apiKey}&region=${this.region}&language=${this.language}`;
      
      const data = await this._fetchWithCors(url);
      
      if (data.status === 'OK' && data.results.length > 0) {
        const result = data.results[0];
        const geocodeResult = {
          lat: result.geometry.location.lat,
          lng: result.geometry.location.lng,
          address: result.formatted_address,
          placeId: result.place_id,
          locationType: result.geometry.location_type,
          confidence: this._calculateConfidence(result)
        };
        
        this.cache.set(cacheKey, geocodeResult);
        return geocodeResult;
      } else if (data.status === 'ZERO_RESULTS') {
        console.log(`No se encontraron resultados para: ${address}`);
        return this._fallbackGeocode(address);
      } else if (data.status === 'REQUEST_DENIED') {
        console.error('❌ API KEY RECHAZADA:', data.error_message);
        return this._fallbackGeocode(address);
      } else {
        console.error(`Error de Google Maps: ${data.status}`);
        return this._fallbackGeocode(address);
      }
    } catch (error) {
      console.error('Error en geocodificación:', error);
      return this._fallbackGeocode(address);
    }
  }

  async reverseGeocode(lat, lng) {
    try {
      if (lat == null || lng == null) {
        return "Coordenadas no disponibles";
      }

      // Validar API key
      if (!this.isApiKeyValid()) {
        return `Coordenadas: ${lat.toFixed(4)}, ${lng.toFixed(4)}`;
      }

      const cacheKey = `reverse:${lat},${lng}`;
      if (this.cache.has(cacheKey)) {
        return this.cache.get(cacheKey);
      }

      const url = `${this.baseGeocodingUrl}?latlng=${lat},${lng}&key=${this.apiKey}&language=${this.language}`;
      
      const data = await this._fetchWithCors(url);
      
      if (data.status === 'OK' && data.results.length > 0) {
        let bestResult = data.results[0];
        
        for (const result of data.results) {
          if (result.types.includes('street_address') || result.types.includes('premise')) {
            bestResult = result;
            break;
          }
        }
        
        const address = bestResult.formatted_address;
        this.cache.set(cacheKey, address);
        return address;
      } else {
        return `Coordenadas: ${lat.toFixed(6)}, ${lng.toFixed(6)}`;
      }
    } catch (error) {
      console.error('Error en reverse geocoding:', error);
      return `Coordenadas: ${lat.toFixed(6)}, ${lng.toFixed(6)}`;
    }
  }

  async getDirections(origin, destination, mode = 'driving') {
    try {
      // Validar API key
      if (!this.isApiKeyValid()) {
        console.warn('API key no configurada para direcciones');
        return null;
      }

      const originStr = `${origin.lat},${origin.lng}`;
      const destinationStr = `${destination.lat},${destination.lng}`;
      
      const cacheKey = `directions:${originStr}:${destinationStr}:${mode}`;
      if (this.cache.has(cacheKey)) {
        return this.cache.get(cacheKey);
      }
      
      const url = `${this.baseDirectionsUrl}?origin=${originStr}&destination=${destinationStr}&mode=${mode}&key=${this.apiKey}&language=${this.language}&units=metric&alternatives=false`;
      
      const data = await this._fetchWithCors(url);
      
      if (data.status === 'OK' && data.routes.length > 0) {
        const route = data.routes[0];
        const leg = route.legs[0];
        
        const directions = {
          distance: leg.distance.value,
          duration: leg.duration.value,
          distanceText: leg.distance.text,
          durationText: leg.duration.text,
          startAddress: leg.start_address,
          endAddress: leg.end_address,
          steps: leg.steps.map(step => ({
            distance: step.distance.text,
            duration: step.duration.text,
            instructions: step.html_instructions,
            travelMode: step.travel_mode
          })),
          polyline: route.overview_polyline.points,
          bounds: route.bounds,
          summary: route.summary,
          warnings: route.warnings || []
        };
        
        this.cache.set(cacheKey, directions);
        return directions;
      } else if (data.status === 'REQUEST_DENIED') {
        console.error('Directions API rechazada - API key inválida');
        return null;
      } else {
        console.error('Directions API error:', data.status, data.error_message);
        return null;
      }
    } catch (error) {
      console.error('Error obteniendo direcciones:', error.message);
      return null;
    }
  }

  // Fallback para geocodificación
  _fallbackGeocode(address) {
    const trimmedLower = address.toLowerCase();
    
    if (trimmedLower.includes('mexicali')) {
      return {
        lat: 32.6633,
        lng: -115.4678,
        address: address,
        confidence: 0.3,
        note: 'Ubicación aproximada de Mexicali'
      };
    } else if (trimmedLower.includes('tijuana')) {
      return {
        lat: 32.5149,
        lng: -117.0382,
        address: address,
        confidence: 0.3,
        note: 'Ubicación aproximada de Tijuana'
      };
    } else if (trimmedLower.includes('ciudad de méxico') || trimmedLower.includes('cdmx') || trimmedLower.includes('mexico city')) {
      return {
        lat: 19.4326,
        lng: -99.1332,
        address: address,
        confidence: 0.3,
        note: 'Ubicación aproximada de CDMX'
      };
    }
    
    // Coordenadas aleatorias cerca de Mexicali como último recurso
    return {
      lat: 32.6633 + (Math.random() * 0.1 - 0.05),
      lng: -115.4678 + (Math.random() * 0.1 - 0.05),
      address: `${address} (ubicación aproximada)`,
      confidence: 0.1,
      note: 'Ubicación estimada'
    };
  }

  // Decodificar polyline de Google Maps
  decodePolyline(encoded) {
    if (!encoded) return [];
    
    const points = [];
    let index = 0, lat = 0, lng = 0;
    
    while (index < encoded.length) {
      let b, shift = 0, result = 0;
      do {
        b = encoded.charCodeAt(index++) - 63;
        result |= (b & 0x1f) << shift;
        shift += 5;
      } while (b >= 0x20);
      const dlat = ((result & 1) ? ~(result >> 1) : (result >> 1));
      lat += dlat;
      
      shift = 0;
      result = 0;
      do {
        b = encoded.charCodeAt(index++) - 63;
        result |= (b & 0x1f) << shift;
        shift += 5;
      } while (b >= 0x20);
      const dlng = ((result & 1) ? ~(result >> 1) : (result >> 1));
      lng += dlng;
      
      points.push([lat / 1e5, lng / 1e5]);
    }
    
    return points;
  }

  // Obtener URL para mapa estático
  getStaticMapUrl(center, markers = [], zoom = 15, size = '600x400', path = null) {
    if (!this.isApiKeyValid()) {
      console.warn('No se puede generar URL de mapa estático - API key no configurada');
      return null;
    }
    
    let url = `${API.googleMaps.staticMaps}?center=${center.lat},${center.lng}&zoom=${zoom}&size=${size}&key=${this.apiKey}`;
    
    markers.forEach((marker, index) => {
      if (marker.location) {
        const color = marker.color || 'red';
        const label = marker.label || String.fromCharCode(65 + index);
        url += `&markers=color:${color}%7Clabel:${label}%7C${marker.location.lat},${marker.location.lng}`;
      }
    });
    
    if (path && path.length > 0) {
      const pathStr = path.map(coord => `${coord[0]},${coord[1]}`).join('|');
      url += `&path=color:0x0000ff80%7Cweight:5%7C${pathStr}`;
    }
    
    return url;
  }

  // Calcular confidencia
  _calculateConfidence(result) {
    const types = result.types;
    
    if (types.includes('street_address')) return 0.9;
    if (types.includes('premise')) return 0.8;
    if (types.includes('subpremise')) return 0.7;
    if (types.includes('route')) return 0.6;
    if (types.includes('locality')) return 0.5;
    if (types.includes('administrative_area_level_1')) return 0.4;
    
    return 0.3;
  }

  // Validar API key
  isApiKeyValid() {
    return this.apiKey && 
           this.apiKey !== 'TU_API_KEY_GOOGLE_MAPS_AQUI' && 
           this.apiKey !== 'AIzaSyD2EZaegVqUU4Y1Uw-DpcuB6dAMQo_Rqz0' && // Ejemplo de key inválida
           this.apiKey.length > 10;
  }
}

// Instancia única del servicio
export const googleMapsService = new GoogleMapsService();
export default googleMapsService;