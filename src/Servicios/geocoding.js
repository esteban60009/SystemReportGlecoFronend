export class GeocodingService {
  constructor() {
    this.apiKey = process.env.REACT_APP_OPENCAGE_API_KEY || 'demo_key';
    this.baseUrl = 'https://api.opencagedata.com/geocode/v1/json';
  }

  async getAddressFromCoords(lat, lng) {
    try {
      const response = await fetch(
        `${this.baseUrl}?q=${lat}+${lng}&key=${this.apiKey}&language=es&pretty=1`
      );
      
      const data = await response.json();
      
      if (data.results && data.results.length > 0) {
        return data.results[0].formatted;
      }
      
      return `Coordenadas: ${lat.toFixed(6)}, ${lng.toFixed(6)}`;
    } catch (error) {
      console.error('Error geocoding:', error);
      return `Ubicación (${lat.toFixed(4)}, ${lng.toFixed(4)})`;
    }
  }
}