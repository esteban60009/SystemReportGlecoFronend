// src/Componentes/FormularioInicial.js - VERSIÓN CON AUTOCOMPLETADO
import React, { useState, useEffect, useCallback, useRef } from "react";
import { REPORT_TYPES, haversineDistanceMeters } from "../constants";
import { getCoordsFromAddress } from "../utils";
import { placesService } from "../Servicios/placesService";

function FormularioInicial({ 
  institucion, 
  setInstitucion, 
  ubicacionUnidad, 
  setUbicacionUnidad,
  onStartService,
  gpsPosition,
  gpsError,
  onRequestGPSPermission,
  isMobile
}) {
  const [error, setError] = useState("");
  const [showPiezaOption, setShowPiezaOption] = useState(false);
  const [destinationCoords, setDestinationCoords] = useState(null);
  const [distanceInfo, setDistanceInfo] = useState({ distance: null, eta: null });
  const [arrivalRadius] = useState(100);
  const [calculating, setCalculating] = useState(false);
  const [autocompleteSuggestions, setAutocompleteSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [selectedPlace, setSelectedPlace] = useState(null);
  const [loadingAutocomplete, setLoadingAutocomplete] = useState(false);
  
  const autocompleteRef = useRef(null);
  const suggestionsRef = useRef(null);

  const sanitizeInput = (input) => {
    if (typeof input !== 'string') return '';
    return input
      .trim()
      .replace(/[<>]/g, '')
      .substring(0, 200);
  };

  // Cerrar sugerencias al hacer clic fuera
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (autocompleteRef.current && !autocompleteRef.current.contains(event.target) &&
          suggestionsRef.current && !suggestionsRef.current.contains(event.target)) {
        setShowSuggestions(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Cargar sugerencias de autocompletado
  useEffect(() => {
    const fetchAutocompleteSuggestions = async () => {
      if (institucion.length < 3) {
        setAutocompleteSuggestions([]);
        setShowSuggestions(false);
        return;
      }

      setLoadingAutocomplete(true);
      
      try {
        let suggestions;
        
        // Intentar con Google Places si está disponible
        if (placesService.autocompleteService) {
          const location = gpsPosition ? { lat: gpsPosition.lat, lng: gpsPosition.lng } : null;
          suggestions = await placesService.getPlaceAutocomplete(institucion, location);
        } else {
          // Fallback a sugerencias simuladas
          suggestions = await placesService.getPlaceAutocompleteFallback(institucion);
        }
        
        setAutocompleteSuggestions(suggestions);
        setShowSuggestions(suggestions.length > 0);
      } catch (error) {
        console.error('Error obteniendo sugerencias:', error);
        setAutocompleteSuggestions([]);
        setShowSuggestions(false);
      } finally {
        setLoadingAutocomplete(false);
      }
    };

    const delayDebounceFn = setTimeout(() => {
      fetchAutocompleteSuggestions();
    }, 300);

    return () => clearTimeout(delayDebounceFn);
  }, [institucion, gpsPosition]);

  const handleSelectPlace = async (place) => {
    setLoadingAutocomplete(true);
    
    try {
      let placeDetails;
      
      // Obtener detalles del lugar
      if (placesService.placesService) {
        placeDetails = await placesService.getPlaceDetails(place.placeId);
      } else {
        placeDetails = await placesService.getPlaceDetailsFallback(place.placeId);
      }
      
      if (placeDetails) {
        // Actualizar campos con la información del lugar
        setInstitucion(placeDetails.name);
        setUbicacionUnidad(placeDetails.formattedAddress || place.description);
        setSelectedPlace(placeDetails);
        
        // Obtener coordenadas
        if (placeDetails.geometry?.location) {
          const coords = {
            lat: placeDetails.geometry.location.lat(),
            lng: placeDetails.geometry.location.lng()
          };
          setDestinationCoords(coords);
          calculateDistanceToCoords(coords);
        }
      }
    } catch (error) {
      console.error('Error seleccionando lugar:', error);
    } finally {
      setShowSuggestions(false);
      setLoadingAutocomplete(false);
    }
  };

  const calculateDistanceToCoords = useCallback(async (destCoords) => {
    if (!gpsPosition || !destCoords) {
      setDistanceInfo({ distance: null, eta: null });
      return;
    }

    setCalculating(true);
    
    try {
      const distance = haversineDistanceMeters(
        gpsPosition.lat,
        gpsPosition.lng,
        destCoords.lat,
        destCoords.lng
      );

      const avgSpeedMps = 13.9;
      const etaSeconds = distance / avgSpeedMps;
      const etaMinutes = Math.max(1, Math.round(etaSeconds / 60));

      setDistanceInfo({
        distance,
        eta: etaMinutes
      });

    } catch (error) {
      console.error("Error calculando distancia:", error);
      setDistanceInfo({ 
        distance: null, 
        eta: null
      });
    } finally {
      setCalculating(false);
    }
  }, [gpsPosition]);

  const calculateDistanceToDestination = useCallback(async (destAddress) => {
    if (!gpsPosition || !destAddress.trim()) {
      setDistanceInfo({ distance: null, eta: null });
      return;
    }

    setCalculating(true);
    
    try {
      const destCoords = await getCoordsFromAddress(destAddress);
      
      if (!destCoords) {
        setDistanceInfo({ 
          distance: null, 
          eta: null
        });
        return;
      }

      setDestinationCoords(destCoords);
      calculateDistanceToCoords(destCoords);

    } catch (error) {
      console.error("Error calculando distancia:", error);
      setDistanceInfo({ 
        distance: null, 
        eta: null
      });
    } finally {
      setCalculating(false);
    }
  }, [gpsPosition, calculateDistanceToCoords]);

  useEffect(() => {
    if (ubicacionUnidad.trim() && !selectedPlace) {
      const timeoutId = setTimeout(() => {
        calculateDistanceToDestination(ubicacionUnidad);
      }, 1000);
      
      return () => clearTimeout(timeoutId);
    } else if (selectedPlace) {
      // Ya calculamos la distancia cuando se seleccionó el lugar
      calculateDistanceToCoords(destinationCoords);
    } else {
      setDistanceInfo({ distance: null, eta: null });
    }
  }, [ubicacionUnidad, calculateDistanceToDestination, selectedPlace, destinationCoords, calculateDistanceToCoords]);

  const handleInputChange = (setter) => (e) => {
    const sanitized = sanitizeInput(e.target.value);
    setter(sanitized);
    setSelectedPlace(null);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    
    const safeInstitucion = sanitizeInput(institucion);
    const safeUbicacion = sanitizeInput(ubicacionUnidad);
    
    if (!safeInstitucion || !safeUbicacion) {
      setError("Ambos campos son obligatorios.");
      return;
    }
    
    if (!gpsPosition) {
      setError("Activa la ubicación GPS antes de iniciar.");
      return;
    }
    
    setError("");
    
    if (showPiezaOption) {
      onStartService("en_espera_pieza", destinationCoords);
    } else {
      onStartService("en_ruta", destinationCoords);
    }
  };

  const renderDistanceInfo = () => {
    if (!gpsPosition || !distanceInfo.distance || calculating) {
      if (calculating && ubicacionUnidad.trim() && gpsPosition) {
        return (
          <div className="calculating-indicator">
            <div className="spinner"></div>
            <span>Calculando distancia...</span>
          </div>
        );
      }
      return null;
    }

    return (
      <div className="distance-info-card">
        <div className="distance-title">
          <span className="distance-icon">📍</span>
          DISTANCIA AL DESTINO
        </div>
        
        <div className="distance-metrics">
          <div className="metric-item">
            <div className="metric-value">{(distanceInfo.distance / 1000).toFixed(1)} km</div>
            <div className="metric-label">Distancia</div>
          </div>
          
          <div className="metric-item">
            <div className="metric-value">{distanceInfo.eta} min</div>
            <div className="metric-label">Tiempo estimado</div>
          </div>
          
          <div className="metric-item">
            <div className="metric-value">{arrivalRadius} m</div>
            <div className="metric-label">Radio de llegada</div>
          </div>
        </div>
        
        <div className="distance-note">
          <small>Cálculo estimado (línea recta)</small>
        </div>
        
        {distanceInfo.distance <= arrivalRadius ? (
          <div className="arrival-message success">
            <span className="arrival-icon">✅</span>
            <span>¡Estás dentro del radio de llegada! ({(distanceInfo.distance).toFixed(0)}m)</span>
          </div>
        ) : (
          <div className="distance-notice">
            Cambiará a "En sitio" cuando estés a {arrivalRadius}m del destino
          </div>
        )}
      </div>
    );
  };

  const renderGPSStatus = () => {
    if (gpsError) {
      return (
        <div className="error-message">
          <strong>Error GPS:</strong> {gpsError}
          <div className="gps-error-help">
            <button
              type="button"
              className="button button-text small"
              onClick={onRequestGPSPermission}
            >
              Reintentar
            </button>
          </div>
        </div>
      );
    }

    if (gpsPosition) {
      return (
        <div>
          <div className="gps-header">
            <div>
              <div className="gps-status-active">
                <span className="icon">📍</span> Ubicación activa
              </div>
              <div className="gps-time">
                Actualizado: {new Date(gpsPosition.timestamp).toLocaleTimeString('es-MX')}
              </div>
            </div>
            <button
              type="button"
              className="button button-secondary small"
              onClick={onRequestGPSPermission}
            >
              Actualizar
            </button>
          </div>
          
          <div className="address-box">
            <div className="address-content">
              <div className="address-icon">📍</div>
              <div className="address-details">
                <div className="address-text">
                  <strong>Dirección:</strong> {gpsPosition.address || "Obteniendo dirección..."}
                </div>
              </div>
            </div>
            
            {gpsPosition.isMoving && (
              <div className="movement-indicator">
                <div className="pulse"></div>
                <span>En movimiento - Seguimiento activo</span>
              </div>
            )}
          </div>
        </div>
      );
    }

    return (
      <div className="gps-inactive">
        <div className="gps-icon">📍</div>
        <div className="gps-message">
          La ubicación GPS se activará para trazabilidad del servicio
        </div>
        <button
          type="button"
          className="button button-primary"
          onClick={onRequestGPSPermission}
        >
          Activar Ubicación GPS
        </button>
      </div>
    );
  };

  return (
    <div className="card">
      <h2>Alta de Servicio - Paso 1/6</h2>
      <p className="section-description">
        Ingresa los datos de la institución y ubicación del servicio.
      </p>

      <form onSubmit={handleSubmit} className="form-responsive">
        <div className="field" ref={autocompleteRef}>
          <span>Nombre de la Institución *</span>
          <div className="autocomplete-container">
            <input
              type="text"
              placeholder="Ej: Hospital General, Clínica..."
              value={institucion}
              onChange={handleInputChange(setInstitucion)}
              onFocus={() => institucion.length >= 3 && setShowSuggestions(true)}
              maxLength={200}
              autoComplete="off"
              className="institution-input"
            />
            {loadingAutocomplete && (
              <div className="autocomplete-loading">
                <div className="spinner small"></div>
              </div>
            )}
          </div>
          
          {showSuggestions && autocompleteSuggestions.length > 0 && (
            <div className="autocomplete-suggestions" ref={suggestionsRef}>
              {autocompleteSuggestions.map((suggestion, index) => (
                <div
                  key={suggestion.placeId || index}
                  className="suggestion-item"
                  onClick={() => handleSelectPlace(suggestion)}
                  onKeyPress={(e) => e.key === 'Enter' && handleSelectPlace(suggestion)}
                  tabIndex={0}
                >
                  <div className="suggestion-main">
                    {suggestion.structured_formatting?.main_text || suggestion.description}
                  </div>
                  <div className="suggestion-secondary">
                    {suggestion.structured_formatting?.secondary_text || ''}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="field">
          <span>Ubicación de la Unidad *</span>
          <input
            type="text"
            placeholder="Ej: C. del Hospital, Centro Cívico, 21000 Mexicali, B.C"
            value={ubicacionUnidad}
            onChange={handleInputChange(setUbicacionUnidad)}
            maxLength={200}
            autoComplete="street-address"
          />
        </div>

        {renderDistanceInfo()}

        <div className="field">
          <span>Tipo de Servicio</span>
          <select defaultValue="instalacion">
            {REPORT_TYPES.map(type => (
              <option key={type.value} value={type.value}>
                {type.label}
              </option>
            ))}
          </select>
        </div>

        <div className="field checkbox-field">
          <label className="checkbox-label">
            <input
              type="checkbox"
              checked={showPiezaOption}
              onChange={(e) => setShowPiezaOption(e.target.checked)}
            />
            <span>¿Requiere pieza/material pendiente?</span>
          </label>
          <small className="checkbox-description">
            Marca esta opción si el servicio está pendiente por piezas o materiales
          </small>
        </div>

        <div className="gps-panel">
          <h3 className="gps-title">Ubicación Actual</h3>
          {renderGPSStatus()}
        </div>

        {error && <div className="error-message">{error}</div>}

        <div className="form-actions">
          <button 
            type="submit" 
            className="button button-primary full-width-mobile"
            disabled={!gpsPosition}
          >
            <span className="button-text">
              {showPiezaOption ? "Iniciar (Espera de Pieza)" : "Iniciar Servicio"}
            </span>
          </button>
          {!gpsPosition && (
            <div className="form-note">
              Debes activar la ubicación GPS primero
            </div>
          )}
        </div>
      </form>
    </div>
  );
}

export default FormularioInicial;