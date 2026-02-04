// src/Servicios/googleMapsClient.js - NUEVO ARCHIVO
import { Loader } from "@googlemaps/js-api-loader";

class GoogleMapsClient {
  constructor() {
    this.apiKey = process.env.REACT_APP_GOOGLE_MAPS_API_KEY;
    this.loader = new Loader({
      apiKey: this.apiKey,
      version: "weekly",
      libraries: ["places", "geocoding", "routes"]
    });
    this.google = null;
    this.geocoder = null;
    this.directionsService = null;
    this.directionsRenderer = null;
    this.isLoaded = false;
  }

  async load() {
    if (this.isLoaded) return this.google;
    
    try {
      this.google = await this.loader.load();
      this.geocoder = new this.google.maps.Geocoder();
      this.directionsService = new this.google.maps.DirectionsService();
      this.directionsRenderer = new this.google.maps.DirectionsRenderer();
      this.isLoaded = true;
      return this.google;
    } catch (error) {
      console.error("Error loading Google Maps:", error);
      throw error;
    }
  }

  async geocode(address) {
    await this.load();
    
    return new Promise((resolve, reject) => {
      this.geocoder.geocode({ address }, (results, status) => {
        if (status === 'OK' && results[0]) {
          const location = results[0].geometry.location;
          resolve({
            lat: location.lat(),
            lng: location.lng(),
            address: results[0].formatted_address,
            placeId: results[0].place_id
          });
        } else {
          reject(new Error(`Geocode failed: ${status}`));
        }
      });
    });
  }

  async reverseGeocode(lat, lng) {
    await this.load();
    
    return new Promise((resolve, reject) => {
      const latLng = new this.google.maps.LatLng(lat, lng);
      
      this.geocoder.geocode({ location: latLng }, (results, status) => {
        if (status === 'OK' && results[0]) {
          resolve(results[0].formatted_address);
        } else {
          reject(new Error(`Reverse geocode failed: ${status}`));
        }
      });
    });
  }

  async getDirections(origin, destination, mode = 'DRIVING') {
    await this.load();
    
    return new Promise((resolve, reject) => {
      this.directionsService.route(
        {
          origin: new this.google.maps.LatLng(origin.lat, origin.lng),
          destination: new this.google.maps.LatLng(destination.lat, destination.lng),
          travelMode: this.google.maps.TravelMode[mode],
          unitSystem: this.google.maps.UnitSystem.METRIC
        },
        (result, status) => {
          if (status === 'OK') {
            const route = result.routes[0].legs[0];
            resolve({
              distance: route.distance.value,
              duration: route.duration.value,
              distanceText: route.distance.text,
              durationText: route.duration.text,
              startAddress: route.start_address,
              endAddress: route.end_address,
              steps: route.steps,
              overviewPolyline: result.routes[0].overview_polyline,
              status: 'OK'
            });
          } else {
            reject(new Error(`Directions request failed: ${status}`));
          }
        }
      );
    });
  }
}

// Instancia única
export const googleMapsClient = new GoogleMapsClient();