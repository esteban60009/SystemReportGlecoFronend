// src/Servicios/placesService.js - Servicio para Google Places API
import { GOOGLE_PLACES_CONFIG } from '../constants';

class PlacesService {
  constructor() {
    this.autocompleteService = null;
    this.placesService = null;
    this.geocoder = null;
    this.sessionToken = null;
    this.initializeServices();
  }

  initializeServices() {
    if (window.google && window.google.maps && window.google.maps.places) {
      this.autocompleteService = new google.maps.places.AutocompleteService();
      this.placesService = new google.maps.places.PlacesService(document.createElement('div'));
      this.geocoder = new google.maps.Geocoder();
      this.sessionToken = new google.maps.places.AutocompleteSessionToken();
    } else {
      console.warn('Google Maps Places API no está disponible');
    }
  }

  async getPlaceAutocomplete(input, location = null) {
    if (!this.autocompleteService || !input || input.length < 3) {
      return [];
    }

    try {
      const request = {
        input: input,
        types: GOOGLE_PLACES_CONFIG.autocompleteTypes,
        componentRestrictions: { country: GOOGLE_PLACES_CONFIG.countries },
        language: GOOGLE_PLACES_CONFIG.language,
        sessionToken: this.sessionToken
      };

      if (location) {
        request.location = new google.maps.LatLng(location.lat, location.lng);
        request.radius = GOOGLE_PLACES_CONFIG.locationBias.radius;
      }

      return new Promise((resolve, reject) => {
        this.autocompleteService.getPlacePredictions(request, (predictions, status) => {
          if (status === google.maps.places.PlacesServiceStatus.OK && predictions) {
            resolve(predictions.map(prediction => ({
              placeId: prediction.place_id,
              description: prediction.description,
              structured_formatting: prediction.structured_formatting,
              types: prediction.types,
              matched_substrings: prediction.matched_substrings
            })));
          } else {
            resolve([]);
          }
        });
      });
    } catch (error) {
      console.error('Error en autocompletado:', error);
      return [];
    }
  }

  async getPlaceDetails(placeId) {
    if (!this.placesService || !placeId) {
      return null;
    }

    try {
      return new Promise((resolve, reject) => {
        this.placesService.getDetails({
          placeId: placeId,
          fields: GOOGLE_PLACES_CONFIG.placeDetailsFields,
          sessionToken: this.sessionToken
        }, (place, status) => {
          if (status === google.maps.places.PlacesServiceStatus.OK && place) {
            resolve({
              placeId: place.place_id,
              name: place.name,
              formattedAddress: place.formatted_address,
              geometry: place.geometry,
              addressComponents: place.address_components,
              phoneNumber: place.formatted_phone_number,
              website: place.website,
              rating: place.rating,
              userRatingsTotal: place.user_ratings_total,
              location: place.geometry?.location
            });
          } else {
            resolve(null);
          }
        });
      });
    } catch (error) {
      console.error('Error obteniendo detalles del lugar:', error);
      return null;
    }
  }

  async geocodeAddress(address) {
    if (!this.geocoder || !address) {
      return null;
    }

    try {
      return new Promise((resolve, reject) => {
        this.geocoder.geocode({
          address: address,
          region: 'mx',
          language: 'es'
        }, (results, status) => {
          if (status === google.maps.GeocoderStatus.OK && results && results.length > 0) {
            const result = results[0];
            resolve({
              formattedAddress: result.formatted_address,
              geometry: result.geometry,
              addressComponents: result.address_components,
              placeId: result.place_id,
              types: result.types
            });
          } else {
            resolve(null);
          }
        });
      });
    } catch (error) {
      console.error('Error en geocodificación:', error);
      return null;
    }
  }

  async reverseGeocode(lat, lng) {
    if (!this.geocoder) {
      return `Coordenadas: ${lat.toFixed(6)}, ${lng.toFixed(6)}`;
    }

    try {
      return new Promise((resolve, reject) => {
        this.geocoder.geocode({
          location: { lat, lng },
          language: 'es'
        }, (results, status) => {
          if (status === google.maps.GeocoderStatus.OK && results && results.length > 0) {
            resolve(results[0].formatted_address);
          } else {
            resolve(`Coordenadas: ${lat.toFixed(6)}, ${lng.toFixed(6)}`);
          }
        });
      });
    } catch (error) {
      console.error('Error en reverse geocoding:', error);
      return `Coordenadas: ${lat.toFixed(6)}, ${lng.toFixed(6)}`;
    }
  }

  // Fallback si Google Places no está disponible
  async getPlaceAutocompleteFallback(input) {
    if (!input || input.length < 3) {
      return [];
    }

    const suggestions = [
      {
        placeId: 'simulated-1',
        description: `${input} - Hospital General de Mexicali`,
        structured_formatting: {
          main_text: 'Hospital General de Mexicali',
          secondary_text: `${input}, Mexicali, B.C.`
        }
      },
      {
        placeId: 'simulated-2',
        description: `${input} - Clínica del IMSS`,
        structured_formatting: {
          main_text: 'Clínica del IMSS',
          secondary_text: `${input}, Mexicali, B.C.`
        }
      },
      {
        placeId: 'simulated-3',
        description: `${input} - Centro de Salud`,
        structured_formatting: {
          main_text: 'Centro de Salud',
          secondary_text: `${input}, Mexicali, B.C.`
        }
      }
    ];

    return suggestions;
  }

  async getPlaceDetailsFallback(placeId) {
    const baseLat = 32.6633;
    const baseLng = -115.4678;

    const details = {
      'simulated-1': {
        placeId: 'simulated-1',
        name: 'Hospital General de Mexicali',
        formattedAddress: 'Calzada de los Héroes, Mexicali, B.C.',
        geometry: {
          location: {
            lat: baseLat + 0.01,
            lng: baseLng + 0.01
          }
        }
      },
      'simulated-2': {
        placeId: 'simulated-2',
        name: 'Clínica del IMSS',
        formattedAddress: 'Avenida Reforma, Mexicali, B.C.',
        geometry: {
          location: {
            lat: baseLat - 0.01,
            lng: baseLng - 0.01
          }
        }
      },
      'simulated-3': {
        placeId: 'simulated-3',
        name: 'Centro de Salud',
        formattedAddress: 'Calle de la Salud, Mexicali, B.C.',
        geometry: {
          location: {
            lat: baseLat + 0.005,
            lng: baseLng - 0.005
          }
        }
      }
    };

    return details[placeId] || null;
  }
}

// Instancia única del servicio
export const placesService = new PlacesService();
export default placesService;