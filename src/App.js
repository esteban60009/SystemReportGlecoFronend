import React, { useMemo, useState, useEffect } from "react";
import "./App.css";
import LoginScreen from "./LoginScreen";
import { 
  STATUS_OPTIONS, 
  STATUS_COLORS, 
  EQUIPMENT_TYPES, 
  REPORT_TYPES,
  haversineDistanceMeters 
} from "./constants";
import { formatDateTime, formatSize, getAddressFromCoords } from "./utils";

/* -------- Componente: Formulario Inicial -------- */

function FormularioInicial({ 
  institucion, 
  setInstitucion, 
  ubicacionUnidad, 
  setUbicacionUnidad, 
  onStartService,
  gpsPosition,
  gpsError,
  onUpdateLocation
}) {
  const [error, setError] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!institucion.trim() || !ubicacionUnidad.trim()) {
      setError("Ambos campos son obligatorios.");
      return;
    }
    
    if (!gpsPosition) {
      setError("Primero activa la ubicación GPS antes de iniciar el servicio.");
      return;
    }
    
    setError("");
    onStartService();
  };

  return (
    <div className="card">
      <h2> Alta de Servicio - Paso 1/4</h2>
      <p className="section-description">
        Ingresa los datos de la institución y ubicación donde se realizará el servicio. La ubicación GPS se activará automáticamente.
      </p>

      <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
        <div className="field">
          <span>Nombre de la Institución *</span>
          <input
            type="text"
            placeholder="Ej: Hospital General, Clínica Especializada..."
            value={institucion}
            onChange={(e) => setInstitucion(e.target.value)}
            maxLength={200}
          />
        </div>

        <div className="field">
          <span>Ubicación de la Unidad *</span>
          <input
            type="text"
            placeholder="Ej: Torre Norte, 3er piso, Consultorio 302..."
            value={ubicacionUnidad}
            onChange={(e) => setUbicacionUnidad(e.target.value)}
            maxLength={200}
          />
        </div>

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

        {/* Panel de ubicación actual */}
        <div className="gps-panel" style={{ 
          background: "rgba(15, 23, 42, 0.7)", 
          borderRadius: "12px", 
          padding: "14px",
          border: gpsPosition ? "1px solid rgba(34, 197, 94, 0.3)" : "1px solid rgba(249, 115, 22, 0.3)"
        }}>
          <h3 style={{ fontSize: "0.9rem", marginBottom: "10px", color: "#fbbf24" }}> Ubicación Actual del Empleado</h3>
          
          {gpsError ? (
            <div className="error-message" style={{ marginBottom: "10px" }}>
               {gpsError}
            </div>
          ) : gpsPosition ? (
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px" }}>
                <div>
                  <div style={{ fontSize: "0.85rem", fontWeight: "600", color: "#22c55e" }}>
                     Ubicación activa
                  </div>
                  <div style={{ fontSize: "0.75rem", color: "#9ca3af" }}>
                    Actualizado: {new Date(gpsPosition.timestamp).toLocaleTimeString('es-MX')}
                  </div>
                </div>
                <button
                  type="button"
                  className="button button-secondary small"
                  onClick={onUpdateLocation}
                >
                   Actualizar
                </button>
              </div>
              
              {/* Mostrar dirección como en Maps */}
              <div style={{ 
                background: "rgba(15, 23, 42, 0.9)", 
                borderRadius: "8px", 
                padding: "12px",
                marginTop: "8px"
              }}>
                <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "8px" }}>
                  <div style={{ fontSize: "1.2rem" }}></div>
                  <div style={{ fontSize: "0.85rem", fontWeight: "600" }}>
                    {gpsPosition.address || "Obteniendo dirección..."}
                  </div>
                </div>
                
                {gpsPosition.isMoving && (
                  <div style={{ 
                    display: "flex", 
                    alignItems: "center", 
                    gap: "6px",
                    fontSize: "0.75rem",
                    color: "#fbbf24",
                    marginTop: "6px"
                  }}>
                    <div className="pulse"></div>
                    <span>El empleado se está moviendo - Seguimiento activo</span>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div style={{ textAlign: "center", padding: "20px" }}>
              <div style={{ fontSize: "2rem", marginBottom: "10px" }}></div>
              <div style={{ fontSize: "0.85rem", marginBottom: "12px", color: "#9ca3af" }}>
                La ubicación GPS se activará al iniciar el servicio para trazabilidad
              </div>
              <button
                type="button"
                className="button button-primary"
                onClick={onUpdateLocation}
              >
                Activar Ubicación GPS
              </button>
            </div>
          )}
        </div>

        {error && <div className="error-message">{error}</div>}

        <div style={{ marginTop: "12px" }}>
          <button 
            type="submit" 
            className="button button-primary"
            disabled={!gpsPosition}
          >
             Iniciar Servicio con Trazabilidad GPS
          </button>
          {!gpsPosition && (
            <div style={{ fontSize: "0.75rem", color: "#fbbf24", marginTop: "8px" }}>
              Nota: Debes activar la ubicación GPS primero
            </div>
          )}
        </div>
      </form>
    </div>
  );
}

/* -------- Componente: Seguimiento GPS -------- */

function SeguimientoGPS({ 
  reportStep, 
  gpsPosition, 
  destinationCoords, 
  arrivalRadius,
  institucion,
  ubicacionUnidad,
  onArrival,
  onCancel 
}) {
  const [distance, setDistance] = useState(null);
  const [eta, setEta] = useState(null);
  const [intervalId, setIntervalId] = useState(null);
  const [locationHistory, setLocationHistory] = useState([]);

  // Guardar historial de ubicaciones para trazabilidad
  useEffect(() => {
    if (gpsPosition && reportStep !== "completado") {
      const newLocation = {
        ...gpsPosition,
        timestamp: new Date().toISOString(),
        step: reportStep
      };
      
      setLocationHistory(prev => {
        const updated = [...prev, newLocation];
        // Mantener solo las últimas 50 ubicaciones para evitar memoria excesiva
        return updated.slice(-50);
      });
    }
  }, [gpsPosition, reportStep]);

  useEffect(() => {
    if (reportStep === "en_ruta" && gpsPosition && destinationCoords) {
      const calculateMetrics = () => {
        const dist = haversineDistanceMeters(
          gpsPosition.lat,
          gpsPosition.lng,
          destinationCoords.lat,
          destinationCoords.lng
        );
        setDistance(dist);
        
        // Calcular ETA basado en velocidad promedio (30 km/h)
        const avgSpeedMps = 8.33; // 30 km/h en m/s
        const etaSeconds = dist / avgSpeedMps;
        setEta(Math.max(1, Math.round(etaSeconds / 60))); // en minutos
        
        // Si está dentro del radio, cambiar a "en_sitio"
        if (dist <= arrivalRadius && reportStep !== "en_sitio") {
          onArrival();
        }
      };
      
      calculateMetrics();
      const id = setInterval(calculateMetrics, 10000); // Actualizar cada 10 segundos
      setIntervalId(id);
      
      return () => clearInterval(id);
    }
  }, [reportStep, gpsPosition, destinationCoords, arrivalRadius, onArrival]);

  useEffect(() => {
    return () => {
      if (intervalId) clearInterval(intervalId);
    };
  }, [intervalId]);

  const getStepStatus = (step) => {
    const steps = ["inicial", "en_ruta", "en_sitio", "completado"];
    const currentIndex = steps.indexOf(reportStep);
    const stepIndex = steps.indexOf(step);
    
    if (stepIndex < currentIndex) return "completed";
    if (stepIndex === currentIndex) return "current";
    return "pending";
  };

  const formatTime = (timestamp) => {
    return new Date(timestamp).toLocaleTimeString('es-MX', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <div className="card">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "16px" }}>
        <div>
          <h2> Seguimiento del Servicio</h2>
          <p className="section-description">
            {reportStep === "en_ruta" ? "En camino al sitio de servicio" : "Servicio en progreso"}
          </p>
        </div>
        <button
          type="button"
          className="button button-ghost small"
          onClick={onCancel}
        >
          Cancelar
        </button>
      </div>

      {/* Barra de progreso */}
      <div style={{ 
        display: "flex", 
        justifyContent: "space-between", 
        position: "relative",
        marginBottom: "30px" 
      }}>
        <div style={{ position: "absolute", top: "20px", left: 0, right: 0, height: "2px", 
          background: "linear-gradient(to right, #f97316 0%, #f97316 33%, rgba(156, 163, 175, 0.3) 33%, rgba(156, 163, 175, 0.3) 100%)" }}>
        </div>
        
        <div style={{ textAlign: "center", zIndex: 2 }}>
          <div style={{
            width: "44px",
            height: "44px",
            borderRadius: "50%",
            background: getStepStatus("inicial") === "completed" ? "#22c55e" : 
                       getStepStatus("inicial") === "current" ? "#f97316" : "#374151",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            margin: "0 auto 8px",
            border: "3px solid #020617",
            fontWeight: "bold",
            fontSize: "0.9rem"
          }}>
            {getStepStatus("inicial") === "completed" ? "" : "1"}
          </div>
          <div style={{ fontSize: "0.75rem", fontWeight: "500" }}>Registro</div>
        </div>
        
        <div style={{ textAlign: "center", zIndex: 2 }}>
          <div style={{
            width: "44px",
            height: "44px",
            borderRadius: "50%",
            background: getStepStatus("en_ruta") === "completed" ? "#22c55e" : 
                       getStepStatus("en_ruta") === "current" ? "#f97316" : "#374151",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            margin: "0 auto 8px",
            border: "3px solid #020617",
            fontWeight: "bold",
            fontSize: "0.9rem"
          }}>
            {getStepStatus("en_ruta") === "completed" ? "" : "2"}
          </div>
          <div style={{ fontSize: "0.75rem", fontWeight: "500" }}>En Ruta</div>
        </div>
        
        <div style={{ textAlign: "center", zIndex: 2 }}>
          <div style={{
            width: "44px",
            height: "44px",
            borderRadius: "50%",
            background: getStepStatus("en_sitio") === "completed" ? "#22c55e" : 
                       getStepStatus("en_sitio") === "current" ? "#f97316" : "#374151",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            margin: "0 auto 8px",
            border: "3px solid #020617",
            fontWeight: "bold",
            fontSize: "0.9rem"
          }}>
            {getStepStatus("en_sitio") === "completed" ? "" : "3"}
          </div>
          <div style={{ fontSize: "0.75rem", fontWeight: "500" }}>En Sitio</div>
        </div>
        
        <div style={{ textAlign: "center", zIndex: 2 }}>
          <div style={{
            width: "44px",
            height: "44px",
            borderRadius: "50%",
            background: getStepStatus("completado") === "completed" ? "#22c55e" : 
                       getStepStatus("completado") === "current" ? "#f97316" : "#374151",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            margin: "0 auto 8px",
            border: "3px solid #020617",
            fontWeight: "bold",
            fontSize: "0.9rem"
          }}>
            {getStepStatus("completado") === "completed" ? "" : "4"}
          </div>
          <div style={{ fontSize: "0.75rem", fontWeight: "500" }}>Completado</div>
        </div>
      </div>

      {/* Información del destino */}
      <div style={{ 
        background: "rgba(249, 115, 22, 0.05)", 
        borderRadius: "12px", 
        padding: "14px",
        border: "1px solid rgba(249, 115, 22, 0.2)",
        marginBottom: "16px"
      }}>
        <div style={{ display: "flex", gap: "12px", marginBottom: "10px" }}>
          <div style={{ fontSize: "1.2rem" }}>🏥</div>
          <div>
            <div style={{ fontSize: "0.9rem", fontWeight: "600" }}>{institucion}</div>
            <div style={{ fontSize: "0.8rem", color: "#9ca3af" }}>{ubicacionUnidad}</div>
          </div>
        </div>
      </div>

      {/* Panel de ubicación actual */}
      <div className="gps-panel" style={{ 
        background: "rgba(15, 23, 42, 0.7)", 
        borderRadius: "12px", 
        padding: "14px",
        border: gpsPosition ? "1px solid rgba(34, 197, 94, 0.3)" : "1px solid rgba(249, 115, 22, 0.3)",
        marginBottom: "16px"
      }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" }}>
          <div>
            <div style={{ fontSize: "0.85rem", fontWeight: "600", color: "#fbbf24" }}> Ubicación Actual</div>
            <div style={{ fontSize: "0.75rem", color: "#9ca3af" }}>Seguimiento en tiempo real</div>
          </div>
          {gpsPosition && (
            <div style={{ fontSize: "0.75rem", color: "#22c55e", fontWeight: "600" }}>
               ACTIVO
            </div>
          )}
        </div>
        
        {gpsPosition ? (
          <div>
            {/* Mostrar dirección como en Maps */}
            <div style={{ 
              background: "rgba(15, 23, 42, 0.9)", 
              borderRadius: "8px", 
              padding: "12px",
              marginBottom: "12px"
            }}>
              <div style={{ display: "flex", alignItems: "flex-start", gap: "10px" }}>
                <div style={{ fontSize: "1.5rem" }}></div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: "0.9rem", fontWeight: "600", marginBottom: "4px" }}>
                    {gpsPosition.address || "Dirección no disponible"}
                  </div>
                  <div style={{ fontSize: "0.75rem", color: "#9ca3af" }}>
                    Actualizado: {formatTime(gpsPosition.timestamp)}
                  </div>
                </div>
              </div>
              
              {gpsPosition.isMoving && (
                <div style={{ 
                  display: "flex", 
                  alignItems: "center", 
                  gap: "8px",
                  fontSize: "0.75rem",
                  color: "#fbbf24",
                  marginTop: "10px",
                  padding: "6px 10px",
                  background: "rgba(245, 158, 11, 0.1)",
                  borderRadius: "6px"
                }}>
                  <div className="pulse"></div>
                  <span>En movimiento - Seguimiento activo</span>
                </div>
              )}
            </div>
            
            {/* Trazabilidad - Historial reciente */}
            {locationHistory.length > 1 && (
              <div style={{ 
                background: "rgba(15, 23, 42, 0.9)", 
                borderRadius: "8px", 
                padding: "12px",
                border: "1px solid rgba(55, 65, 81, 0.9)"
              }}>
                <div style={{ fontSize: "0.8rem", fontWeight: "600", marginBottom: "8px", color: "#fbbf24" }}>
                   Trazabilidad del Recorrido
                </div>
                <div style={{ fontSize: "0.75rem", color: "#9ca3af", marginBottom: "8px" }}>
                  Últimas ubicaciones registradas:
                </div>
                <div style={{ maxHeight: "80px", overflowY: "auto" }}>
                  {locationHistory.slice(-3).map((loc, index) => (
                    <div key={index} style={{ 
                      display: "flex", 
                      justifyContent: "space-between",
                      padding: "6px 0",
                      borderBottom: index < 2 ? "1px solid rgba(55, 65, 81, 0.5)" : "none"
                    }}>
                      <div style={{ fontSize: "0.75rem" }}>
                        {loc.address?.split(',')[0] || "Ubicación"}
                      </div>
                      <div style={{ fontSize: "0.7rem", color: "#9ca3af" }}>
                        {formatTime(loc.timestamp)}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div style={{ textAlign: "center", padding: "20px" }}>
            <div style={{ fontSize: "2rem", marginBottom: "10px" }}></div>
            <div style={{ fontSize: "0.85rem", color: "#9ca3af" }}>
              Esperando activación de GPS...
            </div>
          </div>
        )}
      </div>

      {reportStep === "en_ruta" && gpsPosition && distance !== null && (
        <div className="gps-box" style={{ borderStyle: "solid" }}>
          <div className="gps-line">
            <span>📏 Distancia al destino</span>
            <span className="gps-small" style={{ color: "#fbbf24", fontWeight: "600" }}>
              {(distance / 1000).toFixed(1)} km
            </span>
          </div>
          
          <div className="gps-line">
            <span>⏱️ Tiempo estimado</span>
            <span className="gps-small">
              {eta} min
            </span>
          </div>
          
          <div className="gps-line">
            <span>🎯 Radio de llegada</span>
            <span className="gps-small">
              {arrivalRadius} m
            </span>
          </div>
          
          {distance <= arrivalRadius ? (
            <div style={{ 
              marginTop: "12px", 
              padding: "10px", 
              background: "rgba(34, 197, 94, 0.1)", 
              borderRadius: "8px",
              border: "1px solid rgba(34, 197, 94, 0.3)",
              display: "flex",
              alignItems: "center",
              gap: "8px"
            }}>
              <div style={{ fontSize: "1.2rem" }}></div>
              <div>
                <div style={{ fontSize: "0.85rem", fontWeight: "600" }}>¡Has llegado al sitio!</div>
                <div style={{ fontSize: "0.75rem", color: "#9ca3af" }}>El formulario se habilitará automáticamente</div>
              </div>
            </div>
          ) : (
            <div style={{ marginTop: "12px", fontSize: "0.75rem", color: "#9ca3af", textAlign: "center" }}>
              El estatus cambiará a "En sitio" cuando estés a {arrivalRadius}m del destino
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* -------- Componente: Visor de Instalación -------- */

function VisorInstalacion({ 
  institucion,
  ubicacionUnidad,
  authUser,
  gpsPosition,
  onComplete,
  onCancel
}) {
  const [formData, setFormData] = useState({
    // Datos del cliente
    nombreCliente: "",
    direccion: "",
    
    // Datos del instrumento
    equipo: "",
    marca: "",
    modelo: "",
    serie: "",
    areaEquipo: "",
    
    // Instalación - Ubicación y entorno
    ubicacionPlana: false,
    espacioVentilacion: false,
    sinExposicionExtrema: false,
    
    // Suministro eléctrico
    conexionTierra: false,
    voltajeCorrecto: false,
    reguladorInstalado: false,
    
    // Ensemble y montaje
    modulosInstalados: false,
    fijacionSegura: false,
    cablesFijados: false,
    impresoraInstalada: false,
    impresoraConectada: false,
    etiquetasColocadas: false,
    
    // Conexiones hidráulicas
    lineaAgua: false,
    lineaDrenaje: false,
    conexionOsmosis: false,
    
    // Comprobación de red
    comunicacionServidor: false,
    
    // Verificación funcional
    arranqueCorrecto: false,
    softwareActualizado: false,
    pruebaInicializacion: false,
    pruebaCalibracion: false,
    resultadosRegistrados: false,
    velocidadVerificada: false,
    parametrosConfigurados: false,
    temperaturaInicial: "",
    temperaturaFinal: "",
    
    // Periféricos
    perifericos: [{ marca: "", modelo: "", serie: "" }],
    
    // Material
    materialUtilizado: "",
    comentarios: "",
    
    // Horarios
    horaInicio: "",
    horaTermino: "",
    fechaInicio: "",
    fechaTermino: "",
    
    // Firmas
    firmaCliente: null,
    firmaEspecialista: null,
    
    // Datos de trazabilidad GPS
    ubicacionInicio: null,
    ubicacionFin: null,
    trazabilidadGPS: []
  });

  const [errors, setErrors] = useState({});

  // Inicializar datos de trazabilidad GPS
  useEffect(() => {
    if (gpsPosition && !formData.ubicacionInicio) {
      setFormData(prev => ({
        ...prev,
        ubicacionInicio: {
          address: gpsPosition.address,
          lat: gpsPosition.lat,
          lng: gpsPosition.lng,
          timestamp: new Date().toISOString()
        },
        trazabilidadGPS: [{
          address: gpsPosition.address,
          lat: gpsPosition.lat,
          lng: gpsPosition.lng,
          timestamp: new Date().toISOString(),
          step: "inicio_servicio"
        }]
      }));
    }
  }, [gpsPosition, formData.ubicacionInicio]);

  // Actualizar trazabilidad GPS periódicamente
  useEffect(() => {
    if (!gpsPosition) return;
    
    const interval = setInterval(() => {
      setFormData(prev => ({
        ...prev,
        trazabilidadGPS: [...prev.trazabilidadGPS, {
          address: gpsPosition.address,
          lat: gpsPosition.lat,
          lng: gpsPosition.lng,
          timestamp: new Date().toISOString(),
          step: "en_proceso"
        }]
      }));
    }, 300000); // Actualizar cada 5 minutos
    
    return () => clearInterval(interval);
  }, [gpsPosition]);

  const validateForm = () => {
    const newErrors = {};
    
    if (!formData.nombreCliente.trim()) {
      newErrors.nombreCliente = "El nombre del cliente es obligatorio";
    }
    
    if (!formData.equipo.trim()) {
      newErrors.equipo = "El equipo es obligatorio";
    }
    
    if (!formData.horaInicio) {
      newErrors.horaInicio = "La hora de inicio es obligatoria";
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleCheckboxChange = (field) => {
    setFormData(prev => ({
      ...prev,
      [field]: !prev[field]
    }));
    // Limpiar error si existe
    if (errors[field]) {
      setErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors[field];
        return newErrors;
      });
    }
  };

  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
    // Limpiar error si existe
    if (errors[field]) {
      setErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors[field];
        return newErrors;
      });
    }
  };

  const handleAddPeriferico = () => {
    setFormData(prev => ({
      ...prev,
      perifericos: [...prev.perifericos, { marca: "", modelo: "", serie: "" }]
    }));
  };

  const handleRemovePeriferico = (index) => {
    setFormData(prev => {
      const newPerifericos = [...prev.perifericos];
      newPerifericos.splice(index, 1);
      return { ...prev, perifericos: newPerifericos };
    });
  };

  const handlePerifericoChange = (index, field, value) => {
    setFormData(prev => {
      const newPerifericos = [...prev.perifericos];
      newPerifericos[index][field] = value;
      return { ...prev, perifericos: newPerifericos };
    });
  };

  const handleSign = (type) => {
    const now = new Date();
    const firma = {
      nombre: type === "cliente" ? formData.nombreCliente || "Cliente" : authUser.username,
      fecha: now.toISOString(),
      rol: type === "cliente" ? "Cliente" : authUser.role,
      ubicacion: gpsPosition ? {
        address: gpsPosition.address,
        lat: gpsPosition.lat,
        lng: gpsPosition.lng
      } : null
    };
    
    setFormData(prev => ({
      ...prev,
      [type === "cliente" ? "firmaCliente" : "firmaEspecialista"]: firma
    }));
  };

  const handleSubmit = () => {
    if (!validateForm()) {
      return;
    }

    // Registrar ubicación final
    const completedReport = {
      ...formData,
      institucion,
      ubicacionUnidad,
      ubicacionFin: gpsPosition ? {
        address: gpsPosition.address,
        lat: gpsPosition.lat,
        lng: gpsPosition.lng,
        timestamp: new Date().toISOString()
      } : null,
      fechaCompletado: new Date().toISOString(),
      usuario: authUser.username
    };

    onComplete(completedReport);
  };

  const formatDateTime = (isoString) => {
    const date = new Date(isoString);
    return date.toLocaleString("es-MX", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const formatTime = (isoString) => {
    const date = new Date(isoString);
    return date.toLocaleTimeString('es-MX', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <div className="card card--wide">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "20px" }}>
        <div>
          <h2>📝 Formulario de Instalación</h2>
          <p className="section-description">
            Complete todos los campos del formulario. Los campos con * son obligatorios.
          </p>
        </div>
        <button
          type="button"
          className="button button-ghost small"
          onClick={onCancel}
        >
          Cancelar
        </button>
      </div>

      {/* Información de la institución y trazabilidad */}
      <div style={{ 
        background: "rgba(249, 115, 22, 0.05)", 
        borderRadius: "12px", 
        padding: "16px",
        border: "1px solid rgba(249, 115, 22, 0.2)",
        marginBottom: "24px"
      }}>
        <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "16px" }}>
          <div>
            <div style={{ fontSize: "0.75rem", color: "#9ca3af", marginBottom: "4px" }}>Institución</div>
            <div style={{ fontSize: "0.95rem", fontWeight: "600" }}>{institucion}</div>
          </div>
          <div>
            <div style={{ fontSize: "0.75rem", color: "#9ca3af", marginBottom: "4px" }}>Ubicación</div>
            <div style={{ fontSize: "0.95rem", fontWeight: "600" }}>{ubicacionUnidad}</div>
          </div>
          <div>
            <div style={{ fontSize: "0.75rem", color: "#9ca3af", marginBottom: "4px" }}>Fecha</div>
            <div style={{ fontSize: "0.95rem", fontWeight: "600" }}>
              {new Date().toLocaleDateString('es-MX')}
            </div>
          </div>
        </div>
        
        {/* Panel de trazabilidad GPS */}
        <div style={{ 
          marginTop: "16px", 
          padding: "12px", 
          background: "rgba(15, 23, 42, 0.7)", 
          borderRadius: "8px",
          border: "1px solid rgba(55, 65, 81, 0.9)"
        }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px" }}>
            <div style={{ fontSize: "0.85rem", fontWeight: "600", color: "#fbbf24" }}> Trazabilidad GPS del Servicio</div>
            {gpsPosition && (
              <div style={{ fontSize: "0.75rem", color: "#22c55e", fontWeight: "600" }}>
                 SEGUIMIENTO ACTIVO
              </div>
            )}
          </div>
          
          {gpsPosition ? (
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "12px" }}>
                <div style={{ fontSize: "1.2rem" }}></div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: "0.85rem", fontWeight: "600" }}>
                    Ubicación actual: {gpsPosition.address || "Obteniendo..."}
                  </div>
                  <div style={{ fontSize: "0.75rem", color: "#9ca3af" }}>
                    Última actualización: {formatTime(gpsPosition.timestamp)}
                  </div>
                </div>
              </div>
              
              <div style={{ fontSize: "0.75rem", color: "#9ca3af" }}>
                <span style={{ color: "#22c55e", fontWeight: "600" }}> Trazabilidad activa:</span> Se registran automáticamente las ubicaciones durante el servicio
              </div>
            </div>
          ) : (
            <div style={{ fontSize: "0.8rem", color: "#fbbf24", textAlign: "center", padding: "10px" }}>
               GPS no disponible - La trazabilidad no se está registrando
            </div>
          )}
        </div>
      </div>

      {/* Sección de datos básicos */}
      <div style={{ marginBottom: "24px" }}>
        <h3 style={{ marginBottom: "16px", color: "#fbbf24", fontSize: "1rem" }}>📋 Datos del Cliente y Equipo</h3>
        
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))", gap: "16px" }}>
          <div className="field">
            <span>Nombre del Cliente *</span>
            <input
              type="text"
              value={formData.nombreCliente}
              onChange={(e) => handleInputChange("nombreCliente", e.target.value)}
              placeholder="Nombre completo"
              style={errors.nombreCliente ? { borderColor: "#ef4444" } : {}}
            />
            {errors.nombreCliente && <div style={{ fontSize: "0.75rem", color: "#ef4444", marginTop: "4px" }}>{errors.nombreCliente}</div>}
          </div>
          
          <div className="field">
            <span>Equipo *</span>
            <input
              type="text"
              value={formData.equipo}
              onChange={(e) => handleInputChange("equipo", e.target.value)}
              placeholder="Tipo de equipo"
              style={errors.equipo ? { borderColor: "#ef4444" } : {}}
            />
            {errors.equipo && <div style={{ fontSize: "0.75rem", color: "#ef4444", marginTop: "4px" }}>{errors.equipo}</div>}
          </div>
          
          <div className="field">
            <span>Marca</span>
            <input
              type="text"
              value={formData.marca}
              onChange={(e) => handleInputChange("marca", e.target.value)}
              placeholder="Marca del equipo"
            />
          </div>
          
          <div className="field">
            <span>Modelo</span>
            <input
              type="text"
              value={formData.modelo}
              onChange={(e) => handleInputChange("modelo", e.target.value)}
              placeholder="Modelo del equipo"
            />
          </div>
          
          <div className="field">
            <span>Número de Serie</span>
            <input
              type="text"
              value={formData.serie}
              onChange={(e) => handleInputChange("serie", e.target.value)}
              placeholder="Número de serie"
            />
          </div>
          
          <div className="field">
            <span>Área del Equipo</span>
            <input
              type="text"
              value={formData.areaEquipo}
              onChange={(e) => handleInputChange("areaEquipo", e.target.value)}
              placeholder="Ej: Laboratorio, Quirófano, etc."
            />
          </div>
        </div>
      </div>

      {/* Sección de horarios */}
      <div style={{ marginBottom: "24px" }}>
        <h3 style={{ marginBottom: "16px", color: "#fbbf24", fontSize: "1rem" }}>⏰ Horarios del Servicio</h3>
        
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "16px" }}>
          <div className="field">
            <span>Fecha de Inicio *</span>
            <input
              type="date"
              value={formData.fechaInicio}
              onChange={(e) => handleInputChange("fechaInicio", e.target.value)}
              style={errors.fechaInicio ? { borderColor: "#ef4444" } : {}}
            />
          </div>
          
          <div className="field">
            <span>Hora de Inicio *</span>
            <input
              type="time"
              value={formData.horaInicio}
              onChange={(e) => handleInputChange("horaInicio", e.target.value)}
              style={errors.horaInicio ? { borderColor: "#ef4444" } : {}}
            />
            {errors.horaInicio && <div style={{ fontSize: "0.75rem", color: "#ef4444", marginTop: "4px" }}>{errors.horaInicio}</div>}
          </div>
          
          <div className="field">
            <span>Fecha de Término</span>
            <input
              type="date"
              value={formData.fechaTermino}
              onChange={(e) => handleInputChange("fechaTermino", e.target.value)}
            />
          </div>
          
          <div className="field">
            <span>Hora de Término</span>
            <input
              type="time"
              value={formData.horaTermino}
              onChange={(e) => handleInputChange("horaTermino", e.target.value)}
            />
          </div>
        </div>
      </div>

      {/* Sección de verificación - checkboxes organizados */}
      <div style={{ marginBottom: "24px" }}>
        <h3 style={{ marginBottom: "16px", color: "#fbbf24", fontSize: "1rem" }}>✅ Verificación de Instalación</h3>
        
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: "12px" }}>
          {/* Ubicación y entorno */}
          <div style={{ 
            background: "rgba(15, 23, 42, 0.7)", 
            borderRadius: "10px", 
            padding: "14px",
            border: "1px solid rgba(55, 65, 81, 0.9)"
          }}>
            <div style={{ fontSize: "0.85rem", fontWeight: "600", marginBottom: "10px", color: "#fbbf24" }}> Ubicación y entorno</div>
            {["ubicacionPlana", "espacioVentilacion", "sinExposicionExtrema"].map((field, idx) => (
              <label key={field} style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "8px", fontSize: "0.8rem" }}>
                <input
                  type="checkbox"
                  checked={formData[field]}
                  onChange={() => handleCheckboxChange(field)}
                  style={{ accentColor: "#f97316" }}
                />
                <span>
                  {field === "ubicacionPlana" && "Equipo colocado en área plana, nivelada y libre de vibraciones"}
                  {field === "espacioVentilacion" && "Espacio suficiente para ventilación y mantenimiento"}
                  {field === "sinExposicionExtrema" && "Sin exposición directa a sol, humedad o temperaturas extremas"}
                </span>
              </label>
            ))}
          </div>
          
          {/* Suministro eléctrico */}
          <div style={{ 
            background: "rgba(15, 23, 42, 0.7)", 
            borderRadius: "10px", 
            padding: "14px",
            border: "1px solid rgba(55, 65, 81, 0.9)"
          }}>
            <div style={{ fontSize: "0.85rem", fontWeight: "600", marginBottom: "10px", color: "#fbbf24" }}>⚡ Suministro eléctrico</div>
            {["conexionTierra", "voltajeCorrecto", "reguladorInstalado"].map((field, idx) => (
              <label key={field} style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "8px", fontSize: "0.8rem" }}>
                <input
                  type="checkbox"
                  checked={formData[field]}
                  onChange={() => handleCheckboxChange(field)}
                  style={{ accentColor: "#f97316" }}
                />
                <span>
                  {field === "conexionTierra" && "Conexión a tierra física verificada"}
                  {field === "voltajeCorrecto" && "Voltaje de línea conforme a especificaciones"}
                  {field === "reguladorInstalado" && "Regulador/UPS instalado según requerimiento"}
                </span>
              </label>
            ))}
          </div>
          
          {/* Ensemble y montaje */}
          <div style={{ 
            background: "rgba(15, 23, 42, 0.7)", 
            borderRadius: "10px", 
            padding: "14px",
            border: "1px solid rgba(55, 65, 81, 0.9)"
          }}>
            <div style={{ fontSize: "0.85rem", fontWeight: "600", marginBottom: "10px", color: "#fbbf24" }}>🔧 Ensemble y montaje</div>
            {["modulosInstalados", "fijacionSegura", "cablesFijados", "impresoraInstalada", "impresoraConectada", "etiquetasColocadas"].map((field) => (
              <label key={field} style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "6px", fontSize: "0.8rem" }}>
                <input
                  type="checkbox"
                  checked={formData[field]}
                  onChange={() => handleCheckboxChange(field)}
                  style={{ accentColor: "#f97316" }}
                />
                <span>
                  {field === "modulosInstalados" && "Módulos y accesorios periféricos instalados"}
                  {field === "fijacionSegura" && "Fijación de piezas móviles y seguridad mecánica"}
                  {field === "cablesFijados" && "Cables instalados y fijados con cinchos"}
                  {field === "impresoraInstalada" && "Impresora instalada correctamente"}
                  {field === "impresoraConectada" && "Conexión de impresora verificada"}
                  {field === "etiquetasColocadas" && "Etiquetas colocadas según procedimiento"}
                </span>
              </label>
            ))}
          </div>
          
          {/* Conexiones y verificaciones */}
          <div style={{ 
            background: "rgba(15, 23, 42, 0.7)", 
            borderRadius: "10px", 
            padding: "14px",
            border: "1px solid rgba(55, 65, 81, 0.9)"
          }}>
            <div style={{ fontSize: "0.85rem", fontWeight: "600", marginBottom: "10px", color: "#fbbf24" }}>🔌 Conexiones y verificaciones</div>
            {["lineaAgua", "lineaDrenaje", "conexionOsmosis", "comunicacionServidor", "arranqueCorrecto", "softwareActualizado", "pruebaInicializacion", "pruebaCalibracion", "resultadosRegistrados", "velocidadVerificada", "parametrosConfigurados"].map((field) => (
              <label key={field} style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "6px", fontSize: "0.8rem" }}>
                <input
                  type="checkbox"
                  checked={formData[field]}
                  onChange={() => handleCheckboxChange(field)}
                  style={{ accentColor: "#f97316" }}
                />
                <span>
                  {field === "lineaAgua" && "Línea de entrada de agua tratada conectada"}
                  {field === "lineaDrenaje" && "Línea de drenaje con pendiente adecuada"}
                  {field === "conexionOsmosis" && "Conexión independiente para equipo de ósmosis"}
                  {field === "comunicacionServidor" && "Comunicación con servidor/LIS/HIS verificada"}
                  {field === "arranqueCorrecto" && "Arranque del equipo correcto"}
                  {field === "softwareActualizado" && "Software/firmware actualizado"}
                  {field === "pruebaInicializacion" && "Prueba de inicialización exitosa"}
                  {field === "pruebaCalibracion" && "Prueba de calibración realizada"}
                  {field === "resultadosRegistrados" && "Resultados de prueba registrados"}
                  {field === "velocidadVerificada" && "Velocidad (RPM) verificada"}
                  {field === "parametrosConfigurados" && "Parámetros básicos configurados"}
                </span>
              </label>
            ))}
          </div>
        </div>
      </div>

      {/* Temperaturas */}
      <div style={{ marginBottom: "24px" }}>
        <h3 style={{ marginBottom: "16px", color: "#fbbf24", fontSize: "1rem" }}>🌡️ Temperaturas</h3>
        
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "16px" }}>
          <div className="field">
            <span>Temperatura Inicial (°C)</span>
            <input
              type="number"
              step="0.1"
              value={formData.temperaturaInicial}
              onChange={(e) => handleInputChange("temperaturaInicial", e.target.value)}
              placeholder="Ej: 22.5"
            />
          </div>
          
          <div className="field">
            <span>Temperatura Final (°C)</span>
            <input
              type="number"
              step="0.1"
              value={formData.temperaturaFinal}
              onChange={(e) => handleInputChange("temperaturaFinal", e.target.value)}
              placeholder="Ej: 23.0"
            />
          </div>
        </div>
      </div>

      {/* Periféricos */}
      <div style={{ marginBottom: "24px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
          <h3 style={{ color: "#fbbf24", fontSize: "1rem" }}>🖥️ Periféricos del Equipo</h3>
          <button
            type="button"
            className="button button-ghost small"
            onClick={handleAddPeriferico}
          >
            + Agregar Periférico
          </button>
        </div>
        
        {formData.perifericos.map((periferico, index) => (
          <div key={index} style={{ 
            background: "rgba(15, 23, 42, 0.7)", 
            borderRadius: "10px", 
            padding: "14px",
            border: "1px solid rgba(55, 65, 81, 0.9)",
            marginBottom: "12px"
          }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" }}>
              <div style={{ fontSize: "0.85rem", fontWeight: "600", color: "#fbbf24" }}>Periférico {index + 1}</div>
              {formData.perifericos.length > 1 && (
                <button
                  type="button"
                  className="button button-text small"
                  onClick={() => handleRemovePeriferico(index)}
                  style={{ color: "#ef4444" }}
                >
                  Eliminar
                </button>
              )}
            </div>
            
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "12px" }}>
              <div className="field">
                <span>Marca</span>
                <input
                  type="text"
                  value={periferico.marca}
                  onChange={(e) => handlePerifericoChange(index, "marca", e.target.value)}
                  placeholder="Marca"
                />
              </div>
              
              <div className="field">
                <span>Modelo</span>
                <input
                  type="text"
                  value={periferico.modelo}
                  onChange={(e) => handlePerifericoChange(index, "modelo", e.target.value)}
                  placeholder="Modelo"
                />
              </div>
              
              <div className="field">
                <span>Número de Serie</span>
                <input
                  type="text"
                  value={periferico.serie}
                  onChange={(e) => handlePerifericoChange(index, "serie", e.target.value)}
                  placeholder="Número de serie"
                />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Material y comentarios */}
      <div style={{ marginBottom: "24px" }}>
        <h3 style={{ marginBottom: "16px", color: "#fbbf24", fontSize: "1rem" }}>📦 Material Utilizado y Comentarios</h3>
        
        <div className="field" style={{ marginBottom: "16px" }}>
          <span>Material Utilizado</span>
          <textarea
            value={formData.materialUtilizado}
            onChange={(e) => handleInputChange("materialUtilizado", e.target.value)}
            placeholder="Describa el material utilizado en la instalación..."
            style={{
              width: "100%",
              minHeight: "80px",
              padding: "10px",
              borderRadius: "10px",
              border: "1px solid rgba(148, 163, 184, 0.4)",
              background: "#020617",
              color: "#f9fafb",
              fontSize: "0.85rem",
              fontFamily: "inherit",
              resize: "vertical"
            }}
          />
        </div>
        
        <div className="field">
          <span>Comentarios Adicionales</span>
          <textarea
            value={formData.comentarios}
            onChange={(e) => handleInputChange("comentarios", e.target.value)}
            placeholder="Observaciones, recomendaciones o comentarios adicionales..."
            style={{
              width: "100%",
              minHeight: "80px",
              padding: "10px",
              borderRadius: "10px",
              border: "1px solid rgba(148, 163, 184, 0.4)",
              background: "#020617",
              color: "#f9fafb",
              fontSize: "0.85rem",
              fontFamily: "inherit",
              resize: "vertical"
            }}
          />
        </div>
      </div>

      {/* Firmas */}
      <div style={{ 
        marginTop: "30px", 
        borderTop: "1px solid rgba(148, 163, 184, 0.4)", 
        paddingTop: "20px" 
      }}>
        <h3 style={{ marginBottom: "20px", color: "#fbbf24", fontSize: "1rem" }}>✍️ Firmas</h3>
        
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: "20px" }}>
          {/* Firma del Cliente */}
          <div style={{ 
            background: "rgba(15, 23, 42, 0.7)", 
            borderRadius: "12px", 
            padding: "18px",
            border: formData.firmaCliente ? "1px solid rgba(34, 197, 94, 0.3)" : "1px solid rgba(55, 65, 81, 0.9)"
          }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "16px" }}>
              <div>
                <div style={{ fontSize: "0.85rem", fontWeight: "600", marginBottom: "4px" }}>Firma del Cliente</div>
                <div style={{ fontSize: "0.75rem", color: "#9ca3af" }}>Representante de la institución</div>
              </div>
              {!formData.firmaCliente && (
                <button
                  type="button"
                  className="button button-primary small"
                  onClick={() => handleSign("cliente")}
                >
                  Firmar
                </button>
              )}
            </div>
            
            {formData.firmaCliente ? (
              <div style={{ 
                background: "rgba(34, 197, 94, 0.05)", 
                borderRadius: "8px", 
                padding: "12px",
                border: "1px solid rgba(34, 197, 94, 0.2)"
              }}>
                <div style={{ fontSize: "0.9rem", fontWeight: "600", marginBottom: "6px" }}>
                  {formData.firmaCliente.nombre}
                </div>
                <div style={{ fontSize: "0.75rem", color: "#9ca3af" }}>
                  {formatDateTime(formData.firmaCliente.fecha)}
                </div>
                {formData.firmaCliente.ubicacion && (
                  <div style={{ fontSize: "0.7rem", color: "#6b7280", marginTop: "4px" }}>
                    Ubicación: {formData.firmaCliente.ubicacion.address}
                  </div>
                )}
                <div style={{ 
                  marginTop: "10px", 
                  padding: "8px", 
                  background: "rgba(34, 197, 94, 0.1)", 
                  borderRadius: "6px",
                  fontSize: "0.75rem",
                  textAlign: "center",
                  fontWeight: "600"
                }}>
                  FIRMA REGISTRADA 
                </div>
              </div>
            ) : (
              <div style={{ 
                background: "rgba(55, 65, 81, 0.3)", 
                borderRadius: "8px", 
                padding: "20px",
                border: "1px dashed rgba(148, 163, 184, 0.4)",
                textAlign: "center"
              }}>
                <div style={{ fontSize: "0.8rem", color: "#9ca3af" }}>Esperando firma del cliente...</div>
              </div>
            )}
          </div>
          
          {/* Firma del Especialista */}
          <div style={{ 
            background: "rgba(15, 23, 42, 0.7)", 
            borderRadius: "12px", 
            padding: "18px",
            border: formData.firmaEspecialista ? "1px solid rgba(34, 197, 94, 0.3)" : "1px solid rgba(55, 65, 81, 0.9)"
          }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "16px" }}>
              <div>
                <div style={{ fontSize: "0.85rem", fontWeight: "600", marginBottom: "4px" }}>Firma del Especialista</div>
                <div style={{ fontSize: "0.75rem", color: "#9ca3af" }}>{authUser.role} - {authUser.username}</div>
              </div>
              {!formData.firmaEspecialista && (
                <button
                  type="button"
                  className="button button-primary small"
                  onClick={() => handleSign("especialista")}
                >
                  Firmar
                </button>
              )}
            </div>
            
            {formData.firmaEspecialista ? (
              <div style={{ 
                background: "rgba(34, 197, 94, 0.05)", 
                borderRadius: "8px", 
                padding: "12px",
                border: "1px solid rgba(34, 197, 94, 0.2)"
              }}>
                <div style={{ fontSize: "0.9rem", fontWeight: "600", marginBottom: "6px" }}>
                  {formData.firmaEspecialista.nombre}
                </div>
                <div style={{ fontSize: "0.75rem", color: "#9ca3af" }}>
                  {formatDateTime(formData.firmaEspecialista.fecha)}
                </div>
                {formData.firmaEspecialista.ubicacion && (
                  <div style={{ fontSize: "0.7rem", color: "#6b7280", marginTop: "4px" }}>
                    Ubicación: {formData.firmaEspecialista.ubicacion.address}
                  </div>
                )}
                <div style={{ 
                  marginTop: "10px", 
                  padding: "8px", 
                  background: "rgba(34, 197, 94, 0.1)", 
                  borderRadius: "6px",
                  fontSize: "0.75rem",
                  textAlign: "center",
                  fontWeight: "600"
                }}>
                  FIRMA REGISTRADA 
                </div>
              </div>
            ) : (
              <div style={{ 
                background: "rgba(55, 65, 81, 0.3)", 
                borderRadius: "8px", 
                padding: "20px",
                border: "1px dashed rgba(148, 163, 184, 0.4)",
                textAlign: "center"
              }}>
                <div style={{ fontSize: "0.8rem", color: "#9ca3af" }}>Firma pendiente del especialista</div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Botones de acción */}
      <div style={{ 
        marginTop: "30px", 
        paddingTop: "20px", 
        borderTop: "1px solid rgba(148, 163, 184, 0.4)",
        display: "flex",
        justifyContent: "space-between",
        gap: "12px"
      }}>
        <button
          type="button"
          className="button button-ghost"
          onClick={onCancel}
        >
          Cancelar Servicio
        </button>
        
        <div style={{ display: "flex", gap: "12px" }}>
          <button
            type="button"
            className="button button-secondary"
            onClick={() => {
              // Guardar como borrador
              const draftData = {
                ...formData,
                institucion,
                ubicacionUnidad,
                fechaGuardado: new Date().toISOString(),
                estado: "borrador"
              };
              localStorage.setItem('draft_installation', JSON.stringify(draftData));
              alert('Borrador guardado exitosamente');
            }}
          >
            Guardar Borrador
          </button>
          
          <button
            type="button"
            className="button button-primary"
            onClick={handleSubmit}
            disabled={!formData.firmaCliente || !formData.firmaEspecialista}
          >
            ✅ Finalizar y Cerrar Servicio
          </button>
        </div>
      </div>
    </div>
  );
}

/* -------- App principal (panel de reportes) -------- */

function MainApp({ authUser, onLogout }) {
  // Estados para el flujo de reporte
  const [reportStep, setReportStep] = useState("inicial"); // "inicial", "en_ruta", "en_sitio", "completado"
  const [institucion, setInstitucion] = useState("");
  const [ubicacionUnidad, setUbicacionUnidad] = useState("");
  const [destinationCoords, setDestinationCoords] = useState(null);
  const [arrivalRadius] = useState(100); // metros para considerar "en sitio"
  
  // Estados existentes
  const [reports, setReports] = useState([]);
  const [isDragging, setIsDragging] = useState(false);
  const [dragCounter, setDragCounter] = useState(0);
  const [error, setError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedUserFilter, setSelectedUserFilter] = useState("todos");
  const [sortBy, setSortBy] = useState("fecha_desc");
  const [expandedId, setExpandedId] = useState(null);

  // Estados para GPS
  const [gpsPosition, setGpsPosition] = useState(null);
  const [gpsError, setGpsError] = useState("");
  const [gpsWatchId, setGpsWatchId] = useState(null);

  // Cargar borradores al inicio
  useEffect(() => {
    const savedDraft = localStorage.getItem('draft_installation');
    if (savedDraft) {
      // Opcional: cargar borrador guardado
    }
  }, []);

  // Función para iniciar seguimiento GPS continuo
  const startGPSTracking = () => {
    if (!navigator.geolocation) {
      setGpsError("Geolocalización no soportada por este navegador.");
      return;
    }

    setGpsError("");
    
    // Primero obtener posición actual
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const address = await getAddressFromCoords(pos.coords.latitude, pos.coords.longitude);
        
        setGpsPosition({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracy: pos.coords.accuracy,
          timestamp: pos.timestamp,
          address: address,
          isMoving: false
        });
        
        // Iniciar seguimiento continuo
        const watchId = navigator.geolocation.watchPosition(
          async (watchPos) => {
            const newAddress = await getAddressFromCoords(watchPos.coords.latitude, watchPos.coords.longitude);
            
            setGpsPosition(prev => ({
              lat: watchPos.coords.latitude,
              lng: watchPos.coords.longitude,
              accuracy: watchPos.coords.accuracy,
              timestamp: watchPos.timestamp,
              address: newAddress,
              isMoving: prev ? (
                haversineDistanceMeters(
                  prev.lat,
                  prev.lng,
                  watchPos.coords.latitude,
                  watchPos.coords.longitude
                ) > 10 // Si se movió más de 10 metros, está en movimiento
              ) : false
            }));
          },
          (err) => {
            setGpsError(
              "Error en seguimiento GPS. Verifica permisos del navegador."
            );
            console.error("GPS Watch Error:", err);
          },
          { 
            enableHighAccuracy: true, 
            timeout: 10000, 
            maximumAge: 0,
            distanceFilter: 10 // Actualizar cada 10 metros
          }
        );
        
        setGpsWatchId(watchId);
      },
      (err) => {
        setGpsError(
          "No se pudo obtener la ubicación. Verifica permisos del navegador."
        );
        console.error("GPS Error:", err);
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
    );
  };

  // Detener seguimiento GPS cuando se desmonte el componente
  useEffect(() => {
    return () => {
      if (gpsWatchId !== null) {
        navigator.geolocation.clearWatch(gpsWatchId);
      }
    };
  }, [gpsWatchId]);

  // Funciones para el flujo de servicio
  const handleStartService = () => {
    // Iniciar seguimiento GPS si no está activo
    if (!gpsWatchId) {
      startGPSTracking();
    }

    // En producción, aquí se obtendrían las coordenadas reales de la ubicación desde una API
    // Por ahora usamos coordenadas simuladas
    const simulatedCoords = {
      lat: gpsPosition ? gpsPosition.lat + 0.01 : 19.4326, // Ejemplo: 1km al norte
      lng: gpsPosition ? gpsPosition.lng + 0.01 : -99.1332
    };
    
    setDestinationCoords(simulatedCoords);
    setReportStep("en_ruta");
    
    // Registrar en el historial
    const newReport = {
      id: `service-${Date.now()}`,
      nombre: `Servicio: ${institucion}`,
      institucion,
      ubicacionUnidad,
      usuario: authUser.username,
      fechaRegistro: new Date().toISOString(),
      tipoReporte: "instalacion",
      estatus: "en_ruta",
      tipoEquipo: "general",
      requiereGps: true,
      latDestino: simulatedCoords.lat,
      lngDestino: simulatedCoords.lng,
      radioDestino: arrivalRadius,
      etapaActual: "en_ruta",
      ubicacionInicio: gpsPosition ? {
        address: gpsPosition.address,
        lat: gpsPosition.lat,
        lng: gpsPosition.lng,
        timestamp: new Date().toISOString()
      } : null,
      anexos: [],
      firmas: {
        ingeniero: null,
        encargado: null,
        cliente: null
      },
    };
    
    setReports(prev => [newReport, ...prev]);
  };

  const handleArrival = () => {
    setReportStep("en_sitio");
    
    // Actualizar reporte en el historial
    setReports(prev => prev.map(r => 
      r.id === `service-${reports[0]?.id?.split('-')[1]}` 
        ? { ...r, estatus: "en_sitio", etapaActual: "en_sitio" }
        : r
    ));
  };

  const handleCompleteService = (formData) => {
    // Crear reporte completo
    const completedReport = {
      id: `completed-${Date.now()}`,
      nombre: `Instalación Completada - ${institucion}`,
      tipoArchivo: "formulario",
      tamano: JSON.stringify(formData).length,
      usuario: authUser.username,
      fechaRegistro: new Date().toISOString(),
      fechaCompletado: new Date().toISOString(),
      tipoReporte: "instalacion",
      estatus: "cerrado",
      tipoEquipo: "general",
      requiereGps: true,
      latDestino: destinationCoords?.lat,
      lngDestino: destinationCoords?.lng,
      radioDestino: arrivalRadius,
      latUltima: gpsPosition?.lat,
      lngUltima: gpsPosition?.lng,
      institucion,
      ubicacionUnidad,
      formData, // Datos completos del formulario
      anexos: [],
      firmas: {
        ingeniero: formData.firmaEspecialista,
        encargado: null,
        cliente: formData.firmaCliente
      },
      trazabilidadGPS: formData.trazabilidadGPS || []
    };
    
    setReports(prev => [completedReport, ...prev]);
    setReportStep("completado");
    
    // Detener seguimiento GPS
    if (gpsWatchId) {
      navigator.geolocation.clearWatch(gpsWatchId);
      setGpsWatchId(null);
    }
    
    // Mostrar confirmación
    setTimeout(() => {
      alert('✅ Servicio completado exitosamente. El reporte ha sido guardado en el histórico.');
      
      // Resetear para nuevo reporte
      setInstitucion("");
      setUbicacionUnidad("");
      setReportStep("inicial");
      setDestinationCoords(null);
    }, 500);
  };

  const handleCancelService = () => {
    if (window.confirm('¿Estás seguro de cancelar este servicio? Los datos no guardados se perderán.')) {
      setInstitucion("");
      setUbicacionUnidad("");
      setReportStep("inicial");
      setDestinationCoords(null);
      
      // Detener seguimiento GPS
      if (gpsWatchId) {
        navigator.geolocation.clearWatch(gpsWatchId);
        setGpsWatchId(null);
      }
    }
  };

  // Funciones existentes (modificadas para mantener compatibilidad)
  const handleFiles = (files) => {
    if (!files || files.length === 0) return;

    if (!authUser?.username) {
      setError("Inicia sesión antes de cargar reportes.");
      return;
    }

    setError("");

    const now = new Date();
    const timestamp = now.toISOString();

    const newReports = Array.from(files).map((file, index) => ({
      id: `${Date.now()}-${index}-${Math.random()
        .toString(36)
        .slice(2, 8)}`,
      nombre: file.name,
      tipoArchivo: file.type || "Desconocido",
      tamano: file.size,
      usuario: authUser.username,
      fechaRegistro: timestamp,
      tipoReporte: "",
      estatus: "pendiente",
      tipoEquipo: "general",
      requiereGps: false,
      latDestino: null,
      lngDestino: null,
      radioDestino: 50,
      latUltima: null,
      lngUltima: null,
      anexos: [],
      firmas: {
        ingeniero: null,
        encargado: null,
        cliente: null
      },
    }));

    setReports((prev) => [...newReports, ...prev]);
  };

  const handleDrop = (event) => {
    event.preventDefault();
    event.stopPropagation();
    setIsDragging(false);
    setDragCounter(0);

    const files = event.dataTransfer?.files;
    handleFiles(files);
  };

  const handleDragOver = (event) => {
    event.preventDefault();
    event.stopPropagation();
    event.dataTransfer.dropEffect = "copy";
  };

  const handleDragEnter = (event) => {
    event.preventDefault();
    event.stopPropagation();
    const newCount = dragCounter + 1;
    setDragCounter(newCount);
    setIsDragging(true);
  };

  const handleDragLeave = (event) => {
    event.preventDefault();
    event.stopPropagation();
    const newCount = dragCounter - 1;
    setDragCounter(newCount);
    if (newCount <= 0) {
      setIsDragging(false);
    }
  };

  const handleManualFileSelect = (event) => {
    const files = event.target.files;
    handleFiles(files);
    event.target.value = null;
  };

  const distinctUsers = useMemo(() => {
    const users = new Set(reports.map((r) => r.usuario));
    return Array.from(users);
  }, [reports]);

  const filteredAndSortedReports = useMemo(() => {
    let result = [...reports];

    if (searchTerm.trim()) {
      const term = searchTerm.trim().toLowerCase();
      result = result.filter((r) =>
        r.nombre.toLowerCase().includes(term) ||
        (r.institucion && r.institucion.toLowerCase().includes(term)) ||
        (r.ubicacionUnidad && r.ubicacionUnidad.toLowerCase().includes(term))
      );
    }

    if (selectedUserFilter !== "todos") {
      result = result.filter(
        (r) => r.usuario === selectedUserFilter
      );
    }

    result.sort((a, b) => {
      if (sortBy === "fecha_desc") {
        return (
          new Date(b.fechaRegistro).getTime() -
          new Date(a.fechaRegistro).getTime()
        );
      }
      if (sortBy === "fecha_asc") {
        return (
          new Date(a.fechaRegistro).getTime() -
          new Date(b.fechaRegistro).getTime()
        );
      }
      if (sortBy === "nombre_asc") {
        return a.nombre.localeCompare(b.nombre);
      }
      if (sortBy === "nombre_desc") {
        return b.nombre.localeCompare(a.nombre);
      }
      return 0;
    });

    return result;
  }, [reports, searchTerm, selectedUserFilter, sortBy]);

  const toggleExpand = (id) => {
    setExpandedId((prev) => (prev === id ? null : id));
  };

  const updateReport = (id, changes) => {
    setReports((prev) =>
      prev.map((r) => (r.id === id ? { ...r, ...changes } : r))
    );
  };

  const handleStatusChange = (id, newStatus) => {
    updateReport(id, { estatus: newStatus });
  };

  const handleTipoReporteChange = (id, value) => {
    updateReport(id, { tipoReporte: value });
  };

  const handleTipoEquipoChange = (id, value) => {
    updateReport(id, { tipoEquipo: value });
  };

  const handleToggleGpsRequired = (id, checked) => {
    updateReport(id, { requiereGps: checked });
  };

  const askForGps = () => {
    startGPSTracking();
  };

  const setDestinoFromGps = (id) => {
    if (!gpsPosition) return;
    updateReport(id, {
      latDestino: gpsPosition.lat,
      lngDestino: gpsPosition.lng,
    });
  };

  const marcarEnSitio = (id) => {
    const r = reports.find((rep) => rep.id === id);
    if (!r || !gpsPosition) return;

    const d = haversineDistanceMeters(
      gpsPosition.lat,
      gpsPosition.lng,
      r.latDestino,
      r.lngDestino
    );

    if (d > r.radioDestino) {
      alert(
        ` Aún estás lejos del sitio objetivo (distancia aprox: ${d.toFixed(
          1
        )} m). Radio requerido: ${r.radioDestino} m.`
      );
      return;
    }

    updateReport(id, {
      estatus: "en_sitio",
      latUltima: gpsPosition.lat,
      lngUltima: gpsPosition.lng,
    });
  };

  const canMarkEnSitio = (report) => {
    if (!report.requiereGps) return true;
    if (!gpsPosition) return false;
    if (report.latDestino == null || report.lngDestino == null)
      return false;
    const distance = haversineDistanceMeters(
      gpsPosition.lat,
      gpsPosition.lng,
      report.latDestino,
      report.lngDestino
    );
    return distance <= report.radioDestino;
  };

  const addAttachment = (id, files) => {
    if (!files || files.length === 0) return;

    setReports((prev) =>
      prev.map((r) => {
        if (r.id !== id) return r;
        const existing = r.anexos || [];
        const newOnes = Array.from(files).map((file, index) => {
          const equipoLabel =
            EQUIPMENT_TYPES.find(
              (e) => e.value === r.tipoEquipo
            )?.label || "General";
          return {
            id: `${Date.now()}-${index}`,
            nombre: file.name,
            tipoArchivo: file.type || "Desconocido",
            tamano: file.size,
            titulo: `${equipoLabel} - ${file.name}`,
            fechaSubida: new Date().toISOString(),
          };
        });
        return { ...r, anexos: [...existing, ...newOnes] };
      })
    );
  };

  const signReport = (id, type) => {
    const name =
      type === "ingeniero"
        ? authUser.username
        : `${authUser.username} (${type})`;
    const now = new Date();
    const firma = {
      nombre: name,
      fecha: now.toISOString(),
      rol: authUser.role,
      ubicacion: gpsPosition ? {
        address: gpsPosition.address,
        lat: gpsPosition.lat,
        lng: gpsPosition.lng
      } : null
    };
    setReports((prev) =>
      prev.map((r) =>
        r.id === id
          ? {
              ...r,
              firmas: {
                ...r.firmas,
                [type]: firma,
              },
            }
          : r
      )
    );
  };

  // Render condicional basado en el paso del servicio
  const renderServiceFlow = () => {
    switch(reportStep) {
      case "inicial":
        return (
          <>
            <FormularioInicial
              institucion={institucion}
              setInstitucion={setInstitucion}
              ubicacionUnidad={ubicacionUnidad}
              setUbicacionUnidad={setUbicacionUnidad}
              onStartService={handleStartService}
              gpsPosition={gpsPosition}
              gpsError={gpsError}
              onUpdateLocation={askForGps}
            />
          </>
        );
        
      case "en_ruta":
      case "en_sitio":
        return (
          <>
            <SeguimientoGPS
              reportStep={reportStep}
              gpsPosition={gpsPosition}
              destinationCoords={destinationCoords}
              arrivalRadius={arrivalRadius}
              institucion={institucion}
              ubicacionUnidad={ubicacionUnidad}
              onArrival={handleArrival}
              onCancel={handleCancelService}
            />
            
            {reportStep === "en_sitio" ? (
              <VisorInstalacion
                institucion={institucion}
                ubicacionUnidad={ubicacionUnidad}
                authUser={authUser}
                gpsPosition={gpsPosition}
                onComplete={handleCompleteService}
                onCancel={handleCancelService}
              />
            ) : (
              <div className="card">
                <h2> En camino al sitio</h2>
                <p className="section-description">
                  Dirigiéndose a la ubicación del servicio. El formulario de instalación se habilitará automáticamente al llegar.
                </p>
                
                <div style={{ 
                  background: "rgba(249, 115, 22, 0.05)", 
                  borderRadius: "12px", 
                  padding: "16px",
                  border: "1px solid rgba(249, 115, 22, 0.2)",
                  marginTop: "16px"
                }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "12px" }}>
                    <div style={{ fontSize: "1.5rem" }}>🏥</div>
                    <div>
                      <div style={{ fontSize: "0.95rem", fontWeight: "600" }}>{institucion}</div>
                      <div style={{ fontSize: "0.85rem", color: "#9ca3af" }}>{ubicacionUnidad}</div>
                    </div>
                  </div>
                  
                  <div style={{ fontSize: "0.8rem", color: "#d1d5db" }}>
                    <div style={{ marginBottom: "8px" }}>📋 <strong>Preparación recomendada:</strong></div>
                    <ul style={{ margin: "8px 0", paddingLeft: "20px" }}>
                      <li>Verificar equipo de herramientas</li>
                      <li>Revisar checklist de instalación</li>
                      <li>Confirmar materiales necesarios</li>
                      <li>Preparar documentación del equipo</li>
                    </ul>
                  </div>
                </div>
              </div>
            )}
          </>
        );
        
      case "completado":
        return (
          <>
            <div className="card">
              <h2>✅ Servicio Completado</h2>
              <p className="section-description">
                El servicio ha sido finalizado exitosamente. El reporte ha sido guardado en el histórico.
              </p>
              
              <div style={{ 
                background: "rgba(34, 197, 94, 0.05)", 
                borderRadius: "12px", 
                padding: "20px",
                border: "1px solid rgba(34, 197, 94, 0.2)",
                textAlign: "center",
                marginTop: "16px"
              }}>
                <div style={{ fontSize: "3rem", marginBottom: "16px" }}>🎉</div>
                <div style={{ fontSize: "1.1rem", fontWeight: "600", marginBottom: "8px" }}>¡Servicio Finalizado!</div>
                <div style={{ fontSize: "0.9rem", color: "#9ca3af", marginBottom: "20px" }}>
                  El reporte de instalación para <strong>{institucion}</strong> ha sido registrado exitosamente.
                </div>
                
                <button
                  type="button"
                  className="button button-primary"
                  onClick={() => {
                    setInstitucion("");
                    setUbicacionUnidad("");
                    setReportStep("inicial");
                  }}
                >
                  Iniciar Nuevo Servicio
                </button>
              </div>
            </div>
          </>
        );
        
      default:
        return (
          <>
            <section className="card">
              <div className="card-header">
                <div>
                  <h2> Ingreso de Reportes</h2>
                  <p className="section-description">
                    Arrastra archivos o selecciónalos manualmente. Cada archivo genera un reporte editable.
                  </p>
                </div>
              </div>

              <div
                className={`dropzone ${
                  isDragging ? "dropzone--active" : ""
                }`}
                onDragOver={handleDragOver}
                onDragEnter={handleDragEnter}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
              >
                <div className="dropzone-inner">
                  <div className="dropzone-icon">📄</div>
                  <p className="dropzone-title">
                    Arrastra tus reportes a esta área
                  </p>
                  <p className="dropzone-subtitle">
                    Archivos PDF, Word, Excel, imágenes u otros documentos.
                  </p>
                  <div className="dropzone-divider">
                    <span>o</span>
                  </div>
                  <label className="button button-secondary">
                    Seleccionar archivos
                    <input
                      type="file"
                      multiple
                      onChange={handleManualFileSelect}
                      style={{ display: "none" }}
                    />
                  </label>
                </div>
              </div>

              {error && (
                <div style={{ marginTop: 8 }} className="error-message">
                  {error}
                </div>
              )}
            </section>
          </>
        );
    }
  };

  const getAppTitle = () => {
    switch(reportStep) {
      case "inicial": return "Alta de Servicio";
      case "en_ruta": return "En Ruta al Sitio";
      case "en_sitio": return "Servicio en Sitio";
      case "completado": return "Servicio Completado";
      default: return "Panel de Reportes";
    }
  };

  const getAppSubtitle = () => {
    switch(reportStep) {
      case "inicial": return "Complete los datos para iniciar un nuevo servicio";
      case "en_ruta": return `Dirigiéndose a: ${institucion}`;
      case "en_sitio": return `Realizando servicio en: ${ubicacionUnidad}`;
      case "completado": return "Servicio finalizado exitosamente";
      default: return "Sistema profesional de gestión de reportes y servicios";
    }
  };

  return (
    <div className="app">
      <header className="app-header">
        <div>
          <h1>{getAppTitle()}</h1>
          <p className="app-subtitle">
            {getAppSubtitle()}
          </p>
        </div>
        <div className="header-right">
          <div className="user-chip">
            <span className="user-avatar">
              {authUser.username[0]?.toUpperCase()}
            </span>
            <div className="user-meta">
              <span className="user-name">
                {authUser.username}
              </span>
              <span className="user-role">
                {authUser.role === "ingeniero" ? "Ing. Servicio" : 
                 authUser.role === "supervisor" ? "Supervisor" : 
                 authUser.role === "admin" ? "Administrador" : authUser.role}
              </span>
            </div>
          </div>
          
          {reportStep !== "inicial" && reportStep !== "completado" && (
            <button
              type="button"
              className="button button-ghost small"
              onClick={handleCancelService}
            >
              Cancelar Servicio
            </button>
          )}
          
          <button
            className="button button-text"
            onClick={onLogout}
            style={{ fontSize: "0.75rem" }}
          >
            Cerrar Sesión
          </button>
        </div>
      </header>

      <main className="app-main">
        {renderServiceFlow()}
        
        {/* Histórico de reportes (siempre visible excepto en algunos pasos) */}
        {reportStep !== "en_sitio" && (
          <section className="card card--wide">
            <div className="card-header">
              <div>
                <h2> Histórico de Reportes</h2>
                <p className="section-description">
                  Visualiza todos los reportes, servicios, estatus, anexos y firmas.
                </p>
              </div>

              <div className="toolbar">
                <div className="toolbar-group">
                  <label className="field field-inline">
                    <span>Buscar</span>
                    <input
                      type="text"
                      placeholder="Buscar por nombre, institución o ubicación..."
                      value={searchTerm}
                      onChange={(e) =>
                        setSearchTerm(e.target.value)
                      }
                    />
                  </label>

                  <label className="field field-inline">
                    <span>Filtrar por usuario</span>
                    <select
                      value={selectedUserFilter}
                      onChange={(e) =>
                        setSelectedUserFilter(e.target.value)
                      }
                    >
                      <option value="todos">Todos los usuarios</option>
                      {distinctUsers.map((user) => (
                        <option key={user} value={user}>
                          {user}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="field field-inline">
                    <span>Ordenar por</span>
                    <select
                      value={sortBy}
                      onChange={(e) =>
                        setSortBy(e.target.value)
                      }
                    >
                      <option value="fecha_desc">Más recientes primero</option>
                      <option value="fecha_asc">Más antiguos primero</option>
                      <option value="nombre_asc">Nombre (A → Z)</option>
                      <option value="nombre_desc">Nombre (Z → A)</option>
                    </select>
                  </label>
                </div>
              </div>
            </div>

            <div className="table-wrapper">
              {filteredAndSortedReports.length === 0 ? (
                <div className="empty-state">
                  <p>No hay reportes registrados todavía.</p>
                  <p className="empty-state-subtitle">
                    Una vez que cargues archivos o completes servicios, aparecerán listados aquí.
                  </p>
                </div>
              ) : (
                <table className="reports-table">
                  <thead>
                    <tr>
                      <th>Reporte/Servicio</th>
                      <th>Usuario</th>
                      <th>Fecha</th>
                      <th>Tamaño/Tipo</th>
                      <th>Estatus</th>
                      <th>Institución</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredAndSortedReports.map((report) => {
                      const statusColor =
                        STATUS_COLORS[report.estatus] ||
                        STATUS_COLORS.pendiente;

                      return (
                        <React.Fragment key={report.id}>
                          <tr className="report-row">
                            <td className="cell-primary">
                              <div className="file-name">
                                <span className="file-icon">
                                  {report.tipoArchivo === "formulario" ? "📋" : "📎"}
                                </span>
                                <div className="file-title-wrap">
                                  <span className="file-title">
                                    {report.nombre}
                                  </span>
                                  <span className="file-subtitle">
                                    {report.tipoReporte ||
                                      (report.institucion ? `Instalación - ${report.institucion}` : "Sin tipo asignado")}
                                  </span>
                                </div>
                              </div>
                            </td>
                            <td>{report.usuario}</td>
                            <td>
                              {formatDateTime(
                                report.fechaRegistro
                              )}
                            </td>
                            <td>
                              {report.tamano ? formatSize(report.tamano) : "Formulario"}
                            </td>
                            <td>
                              <span
                                className="status-pill"
                                style={{
                                  backgroundColor: statusColor,
                                }}
                              >
                                {
                                  STATUS_OPTIONS.find(
                                    (s) => s.value === report.estatus
                                  )?.label
                                }
                              </span>
                            </td>
                            <td>
                              {report.institucion || "N/A"}
                            </td>
                            <td>
                              <button
                                type="button"
                                className="button button-ghost"
                                onClick={() =>
                                  toggleExpand(report.id)
                                }
                              >
                                {expandedId === report.id
                                  ? "Ocultar"
                                  : "Detalles"}
                              </button>
                            </td>
                          </tr>

                          {expandedId === report.id && (
                            <tr className="report-details-row">
                              <td colSpan={7}>
                                <div className="details-grid">
                                  {/* Columna 1: generales */}
                                  <div className="details-column">
                                    <h3>Configuración</h3>

                                    <label className="field">
                                      <span>Tipo de reporte</span>
                                      <input
                                        type="text"
                                        placeholder="Ej. Instalación, Mantenimiento..."
                                        value={
                                          report.tipoReporte || ""
                                        }
                                        onChange={(e) =>
                                          handleTipoReporteChange(
                                            report.id,
                                            e.target.value
                                          )
                                        }
                                      />
                                    </label>

                                    <label className="field">
                                      <span>Tipo de equipo</span>
                                      <select
                                        value={report.tipoEquipo}
                                        onChange={(e) =>
                                          handleTipoEquipoChange(
                                            report.id,
                                            e.target.value
                                          )
                                        }
                                      >
                                        {EQUIPMENT_TYPES.map(
                                          (t) => (
                                            <option
                                              key={t.value}
                                              value={t.value}
                                            >
                                              {t.label}
                                            </option>
                                          )
                                        )}
                                      </select>
                                    </label>

                                    <label className="field">
                                      <span>Estatus</span>
                                      <select
                                        value={report.estatus}
                                        onChange={(e) =>
                                          handleStatusChange(
                                            report.id,
                                            e.target.value
                                          )
                                        }
                                      >
                                        {STATUS_OPTIONS.map((s) => (
                                          <option
                                            key={s.value}
                                            value={s.value}
                                          >
                                            {s.label}
                                          </option>
                                        ))}
                                      </select>
                                    </label>
                                    
                                    {report.institucion && (
                                      <div style={{ marginTop: "12px", padding: "10px", background: "rgba(249, 115, 22, 0.05)", borderRadius: "8px" }}>
                                        <div style={{ fontSize: "0.75rem", color: "#9ca3af", marginBottom: "4px" }}>Institución</div>
                                        <div style={{ fontSize: "0.85rem", fontWeight: "600" }}>{report.institucion}</div>
                                        {report.ubicacionUnidad && (
                                          <div style={{ fontSize: "0.8rem", color: "#d1d5db", marginTop: "4px" }}>{report.ubicacionUnidad}</div>
                                        )}
                                      </div>
                                    )}
                                    
                                    {report.formData?.trazabilidadGPS && report.formData.trazabilidadGPS.length > 0 && (
                                      <div style={{ marginTop: "12px", padding: "10px", background: "rgba(34, 197, 94, 0.05)", borderRadius: "8px" }}>
                                        <div style={{ fontSize: "0.75rem", color: "#9ca3af", marginBottom: "4px" }}> Trazabilidad GPS</div>
                                        <div style={{ fontSize: "0.75rem", color: "#22c55e", fontWeight: "600" }}>
                                          {report.formData.trazabilidadGPS.length} ubicaciones registradas
                                        </div>
                                      </div>
                                    )}
                                  </div>

                                  {/* Columna 2: GPS */}
                                  <div className="details-column">
                                    <h3>Ubicación y estatus en sitio</h3>

                                    <label className="field field-inline">
                                      <span>
                                        Requiere presencia en sitio
                                      </span>
                                      <div className="inline-toggle">
                                        <input
                                          type="checkbox"
                                          checked={
                                            report.requiereGps
                                          }
                                          onChange={(e) =>
                                            handleToggleGpsRequired(
                                              report.id,
                                              e.target.checked
                                            )
                                          }
                                        />
                                        <span>
                                          Habilitar control por
                                          geolocalización
                                        </span>
                                      </div>
                                    </label>

                                    <div className="gps-box">
                                      <div className="gps-line">
                                        <span>Destino</span>
                                        <span className="gps-small">
                                          {report.latDestino != null
                                            ? ` ${report.formData?.ubicacionInicio?.address || "Ubicación destino"}`
                                            : "Sin destino definido"}
                                        </span>
                                      </div>
                                      <div className="gps-buttons">
                                        <button
                                          type="button"
                                          className="button button-secondary small"
                                          onClick={() =>
                                            setDestinoFromGps(
                                              report.id
                                            )
                                          }
                                          disabled={!gpsPosition}
                                        >
                                          Usar ubicación actual
                                        </button>
                                        <button
                                          type="button"
                                          className="button button-primary small"
                                          onClick={() =>
                                            marcarEnSitio(report.id)
                                          }
                                          disabled={
                                            report.requiereGps &&
                                            !canMarkEnSitio(report)
                                          }
                                        >
                                          Marcar EN SITIO
                                        </button>
                                      </div>
                                      {report.requiereGps &&
                                        gpsPosition &&
                                        report.latDestino != null &&
                                        report.lngDestino != null && (
                                          <div className="gps-distance">
                                            Distancia actual al
                                            destino:{" "}
                                            {haversineDistanceMeters(
                                              gpsPosition.lat,
                                              gpsPosition.lng,
                                              report.latDestino,
                                              report.lngDestino
                                            ).toFixed(1)}{" "}
                                            m
                                          </div>
                                        )}
                                    </div>
                                  </div>

                                  {/* Columna 3: Anexos y firmas */}
                                  <div className="details-column">
                                    <h3>Anexos y firmas</h3>

                                    <div className="anexos-block">
                                      <label className="field">
                                        <span>Anexar archivos</span>
                                        <label className="button button-secondary small">
                                          Agregar anexo
                                          <input
                                            type="file"
                                            multiple
                                            style={{ display: "none" }}
                                            onChange={(e) => {
                                              addAttachment(
                                                report.id,
                                                e.target.files
                                              );
                                              e.target.value = null;
                                            }}
                                          />
                                        </label>
                                      </label>

                                      {(!report.anexos ||
                                        report.anexos.length ===
                                          0) && (
                                        <div className="anexos-empty">
                                          Sin anexos registrados.
                                        </div>
                                      )}

                                      {report.anexos &&
                                        report.anexos.length > 0 && (
                                          <ul className="anexos-list">
                                            {report.anexos.map(
                                              (a) => (
                                                <li
                                                  key={a.id}
                                                  className="anexo-item"
                                                >
                                                  <div>
                                                    <div className="anexo-title">
                                                      {a.titulo}
                                                    </div>
                                                    <div className="anexo-meta">
                                                      {a.nombre} ·{" "}
                                                      {formatSize(a.tamano)} ·{" "}
                                                      {new Date(a.fechaSubida).toLocaleDateString()}
                                                    </div>
                                                  </div>
                                                </li>
                                              )
                                            )}
                                          </ul>
                                        )}
                                    </div>

                                    <div className="firmas-block">
                                      <div className="firma-row">
                                        <div>
                                          <div className="firma-label">
                                            Firma Ingeniero
                                          </div>
                                          <div className="firma-value">
                                            {report.firmas.ingeniero ? (
                                              <>
                                                <div>
                                                  {
                                                    report.firmas
                                                      .ingeniero
                                                      .nombre
                                                  }
                                                </div>
                                                <div className="firma-date">
                                                  {formatDateTime(
                                                    report.firmas.ingeniero.fecha
                                                  )}
                                                </div>
                                                {report.firmas.ingeniero.ubicacion && (
                                                  <div style={{ fontSize: "0.7rem", color: "#6b7280" }}>
                                                     {report.firmas.ingeniero.ubicacion.address}
                                                  </div>
                                                )}
                                              </>
                                            ) : (
                                              "Sin firma"
                                            )}
                                          </div>
                                        </div>
                                        <button
                                          type="button"
                                          className="button button-primary small"
                                          onClick={() =>
                                            signReport(
                                              report.id,
                                              "ingeniero"
                                            )
                                          }
                                        >
                                          Firmar
                                        </button>
                                      </div>

                                      <div className="firma-row">
                                        <div>
                                          <div className="firma-label">
                                            Firma Encargado
                                          </div>
                                          <div className="firma-value">
                                            {report.firmas.encargado ? (
                                              <>
                                                <div>
                                                  {
                                                    report.firmas
                                                      .encargado
                                                      .nombre
                                                  }
                                                </div>
                                                <div className="firma-date">
                                                  {formatDateTime(
                                                    report.firmas.encargado.fecha
                                                  )}
                                                </div>
                                                {report.firmas.encargado.ubicacion && (
                                                  <div style={{ fontSize: "0.7rem", color: "#6b7280" }}>
                                                     {report.firmas.encargado.ubicacion.address}
                                                  </div>
                                                )}
                                              </>
                                            ) : (
                                              "Sin firma"
                                            )}
                                          </div>
                                        </div>
                                        <button
                                          type="button"
                                          className="button button-secondary small"
                                          onClick={() =>
                                            signReport(
                                              report.id,
                                              "encargado"
                                            )
                                          }
                                        >
                                          Firmar
                                        </button>
                                      </div>
                                      
                                      {report.firmas.cliente && (
                                        <div className="firma-row">
                                          <div>
                                            <div className="firma-label">
                                              Firma Cliente
                                            </div>
                                            <div className="firma-value">
                                              <div>
                                                {report.firmas.cliente.nombre}
                                              </div>
                                              <div className="firma-date">
                                                {formatDateTime(
                                                  report.firmas.cliente.fecha
                                                )}
                                              </div>
                                              {report.firmas.cliente.ubicacion && (
                                                <div style={{ fontSize: "0.7rem", color: "#6b7280" }}>
                                                   {report.firmas.cliente.ubicacion.address}
                                                </div>
                                              )}
                                            </div>
                                          </div>
                                          <div style={{ fontSize: "0.7rem", color: "#22c55e", fontWeight: "600" }}>
                                             FIRMADO
                                          </div>
                                        </div>
                                      )}
                                    </div>
                                  </div>
                                </div>
                              </td>
                            </tr>
                          )}
                        </React.Fragment>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}

/* -------- App raíz -------- */

function App() {
  const [authUser, setAuthUser] = useState(null);

  if (!authUser) {
    return <LoginScreen onLogin={setAuthUser} />;
  }

  return (
    <MainApp
      authUser={authUser}
      onLogout={() => setAuthUser(null)}
    />
  );
}

export default App;