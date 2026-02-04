// src/App.js - VERSIÓN CORREGIDA
import React, { useState, useCallback, useMemo } from "react";
import "./App.css";
import LoginScreen from "./LoginScreen";

// Importar hooks
import { useResponsive } from './hooks/useResponsive';
import useReportsManagement from './hooks/useReportsManagement';
import useGPSTracking from './hooks/useGPSTracking';

// Importar componentes
import FormularioInicial from './Componentes/FormularioInicial';
import SeguimientoGPS from './Componentes/SeguimientoGPS';
import EsperaPiezaForm from './Componentes/EsperaPiezaForm';
import EsperaFirmaForm from './Componentes/EsperaFirmaForm';
import ReportDetails from './Componentes/ReportDetails';

// Importar utilidades
import { STATUS_OPTIONS, STATUS_COLORS, DEFAULT_REPORT } from "./constants";
import { formatDateTime, sanitizeInput } from "./utils";

// ==================== COMPONENTE PRINCIPAL ====================

function MainApp({ authUser, onLogout }) {
  const { isMobile, hasTouch } = useResponsive();
  
  const [reportStep, setReportStep] = useState("inicial");
  const [institucion, setInstitucion] = useState("");
  const [ubicacionUnidad, setUbicacionUnidad] = useState("");
  const [destinationCoords, setDestinationCoords] = useState(null);
  const [arrivalRadius] = useState(100);
  const [piezaInfo, setPiezaInfo] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  
  // Hooks personalizados
  const {
    gpsPosition,
    gpsError,
    isTracking,
    requestGPSPermission,
    stopGPSTracking
  } = useGPSTracking();
  
  const {
    reports,
    filteredAndSortedReports,
    searchTerm,
    setSearchTerm,
    selectedUserFilter,
    setSelectedUserFilter,
    sortBy,
    setSortBy,
    expandedId,
    toggleExpand,
    distinctUsers,
    addReport,
    updateReport
  } = useReportsManagement([]);

  const handleStartService = useCallback(async (initialStep = "en_ruta", destCoords = null) => {
    try {
      setIsLoading(true);
      const safeInstitucion = sanitizeInput(institucion);
      const safeUbicacion = sanitizeInput(ubicacionUnidad);
      
      if (!safeInstitucion || !safeUbicacion) {
        alert("Por favor ingresa datos válidos para institución y ubicación");
        setIsLoading(false);
        return;
      }
      
      let finalDestCoords = destCoords;
      
      if (!finalDestCoords && safeUbicacion.trim()) {
        const { getCoordsFromAddress } = await import('./utils');
        const geocoded = await getCoordsFromAddress(safeUbicacion);
        if (geocoded) {
          finalDestCoords = { lat: geocoded.lat, lng: geocoded.lng };
        }
      }
      
      if (!finalDestCoords) {
        finalDestCoords = {
          lat: gpsPosition ? gpsPosition.lat + 0.01 : 19.4326,
          lng: gpsPosition ? gpsPosition.lng + 0.01 : -99.1332
        };
      }
      
      setDestinationCoords(finalDestCoords);
      setReportStep(initialStep);
      
      const newReport = {
        ...DEFAULT_REPORT,
        id: `service-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        nombre: `Servicio: ${safeInstitucion}`,
        institucion: safeInstitucion,
        ubicacionUnidad: safeUbicacion,
        usuario: authUser.username,
        fechaRegistro: new Date().toISOString(),
        tipoReporte: "instalacion",
        estatus: initialStep,
        tipoEquipo: "general",
        requiereGps: true,
        latDestino: finalDestCoords.lat,
        lngDestino: finalDestCoords.lng,
        radioDestino: arrivalRadius,
        etapaActual: initialStep,
        ubicacionInicio: gpsPosition ? {
          address: gpsPosition.address,
          lat: gpsPosition.lat,
          lng: gpsPosition.lng,
          timestamp: new Date().toISOString()
        } : null,
        piezaInfo: initialStep === "en_espera_pieza" ? piezaInfo : null,
        usuarioInfo: {
          username: authUser.username,
          role: authUser.role,
          userId: authUser.userId
        }
      };
      
      addReport(newReport);
      
    } catch (error) {
      console.error("Error iniciando servicio:", error);
      alert("Error al obtener ubicación. Usando ubicación simulada.");
      
      const simulatedCoords = {
        lat: gpsPosition ? gpsPosition.lat + 0.01 : 19.4326,
        lng: gpsPosition ? gpsPosition.lng + 0.01 : -99.1332
      };
      
      setDestinationCoords(simulatedCoords);
      setReportStep(initialStep);
    } finally {
      setIsLoading(false);
    }
  }, [institucion, ubicacionUnidad, gpsPosition, authUser, arrivalRadius, addReport, piezaInfo]);

  const handleProceedToRoute = useCallback((infoPieza) => {
    setPiezaInfo(infoPieza);
    setReportStep("en_ruta");
    
    if (reports.length > 0) {
      const latestReport = reports[0];
      updateReport(latestReport.id, { 
        estatus: "en_ruta", 
        etapaActual: "en_ruta",
        piezaInfo: infoPieza,
        fechaEnRuta: new Date().toISOString()
      });
    }
  }, [reports, updateReport]);

  const handleArrival = useCallback(() => {
    setReportStep("en_sitio");
    
    if (reports.length > 0) {
      const latestReport = reports[0];
      updateReport(latestReport.id, { 
        estatus: "en_sitio", 
        etapaActual: "en_sitio",
        fechaEnSitio: new Date().toISOString()
      });
    }
  }, [reports, updateReport]);

  const handleRequestSignature = useCallback(() => {
    setReportStep("en_espera_firma");
    
    if (reports.length > 0) {
      const latestReport = reports[0];
      updateReport(latestReport.id, { 
        estatus: "en_espera_firma", 
        etapaActual: "en_espera_firma",
        fechaEsperaFirma: new Date().toISOString()
      });
    }
  }, [reports, updateReport]);

  const handleCompleteWithSignature = useCallback((infoFirma) => {
    const latestReport = reports[0];
    if (latestReport) {
      updateReport(latestReport.id, { 
        estatus: "cerrado", 
        etapaActual: "cerrado",
        firmaInfo: infoFirma,
        fechaCompletado: new Date().toISOString(),
        tiempoTotalServicio: Math.round(
          (new Date() - new Date(latestReport.fechaRegistro)) / 60000
        )
      });
    }
    
    setReportStep("cerrado");
    stopGPSTracking();
  }, [reports, updateReport, stopGPSTracking]);

  const handleCancelService = useCallback(() => {
    if (window.confirm('¿Estás seguro de cancelar este servicio? Los datos no guardados se perderán.')) {
      setInstitucion("");
      setUbicacionUnidad("");
      setReportStep("inicial");
      setDestinationCoords(null);
      setPiezaInfo(null);
      stopGPSTracking();
    }
  }, [stopGPSTracking]);

  const renderServiceFlow = useCallback(() => {
    switch(reportStep) {
      case "inicial":
        return (
          <FormularioInicial
            institucion={institucion}
            setInstitucion={setInstitucion}
            ubicacionUnidad={ubicacionUnidad}
            setUbicacionUnidad={setUbicacionUnidad}
            onStartService={handleStartService}
            gpsPosition={gpsPosition}
            gpsError={gpsError}
            onRequestGPSPermission={requestGPSPermission}
            isMobile={isMobile}
            isLoading={isLoading}
          />
        );
        
      case "en_espera_pieza":
        return (
          <EsperaPiezaForm
            institucion={institucion}
            ubicacionUnidad={ubicacionUnidad}
            onProceedToRoute={handleProceedToRoute}
            onCancel={handleCancelService}
            isMobile={isMobile}
          />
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
              isMobile={isMobile}
              isTracking={isTracking}
            />
            
            {reportStep === "en_sitio" && (
              <div className="card">
                <h2>Formulario de Instalación</h2>
                <p className="section-description">
                  Complete el formulario de instalación para finalizar el servicio.
                </p>
                <div className="preparation-box">
                  <div className="destination-preview">
                    <div className="destination-icon">🏥</div>
                    <div>
                      <div className="destination-name">{institucion}</div>
                      <div className="destination-location">{ubicacionUnidad}</div>
                    </div>
                  </div>
                  
                  <div className="action-buttons">
                    <button
                      type="button"
                      className="button button-primary"
                      onClick={() => {
                        alert('Formulario de instalación abierto');
                      }}
                    >
                      Abrir Formulario
                    </button>
                    
                    <button
                      type="button"
                      className="button button-secondary"
                      onClick={handleRequestSignature}
                    >
                      Esperar Firma
                    </button>
                  </div>
                </div>
              </div>
            )}
          </>
        );
        
      case "en_espera_firma":
        return (
          <EsperaFirmaForm
            institucion={institucion}
            ubicacionUnidad={ubicacionUnidad}
            onComplete={handleCompleteWithSignature}
            onCancel={() => setReportStep("en_sitio")}
            isMobile={isMobile}
          />
        );
        
      case "cerrado":
        return (
          <div className="card">
            <h2>Servicio Completado</h2>
            <p className="section-description">
              El servicio ha sido finalizado exitosamente.
            </p>
            
            <div className="completion-card">
              <div className="completion-icon">🎉</div>
              <div className="completion-title">¡Servicio Finalizado!</div>
              <div className="completion-message">
                El reporte para <strong>{institucion}</strong> ha sido registrado correctamente.
              </div>
              
              <div className="completion-actions">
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
                <button
                  type="button"
                  className="button button-ghost"
                  onClick={() => {
                    // Exportar reporte
                    if (reports.length > 0) {
                      const report = reports[0];
                      const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
                      const url = URL.createObjectURL(blob);
                      const a = document.createElement('a');
                      a.href = url;
                      a.download = `reporte-${report.id}.json`;
                      a.click();
                    }
                  }}
                >
                  Exportar Reporte
                </button>
              </div>
            </div>
          </div>
        );
        
      default:
        return (
          <div className="card">
            <h2>Estado Desconocido</h2>
            <p className="section-description">
              El estado del servicio no es válido.
            </p>
            <button
              type="button"
              className="button button-primary"
              onClick={() => setReportStep("inicial")}
            >
              Volver al Inicio
            </button>
          </div>
        );
    }
  }, [reportStep, institucion, ubicacionUnidad, gpsPosition, gpsError, isMobile, destinationCoords, arrivalRadius, handleStartService, requestGPSPermission, handleProceedToRoute, handleArrival, handleCancelService, handleRequestSignature, handleCompleteWithSignature, isLoading, isTracking, reports]);

  const { appTitle, appSubtitle } = useMemo(() => {
    const titles = {
      inicial: { 
        title: "Alta de Servicio", 
        subtitle: "Complete los datos para iniciar un nuevo servicio" 
      },
      en_espera_pieza: { 
        title: "Espera de Pieza", 
        subtitle: `Esperando pieza para: ${institucion}` 
      },
      en_ruta: { 
        title: "En Ruta", 
        subtitle: `Dirigiéndose a: ${institucion}` 
      },
      en_sitio: { 
        title: "En Sitio", 
        subtitle: `Realizando servicio en: ${ubicacionUnidad}` 
      },
      en_espera_firma: { 
        title: "Espera de Firma", 
        subtitle: `Esperando firma para: ${institucion}` 
      },
      cerrado: { 
        title: "Servicio Completado", 
        subtitle: "Servicio finalizado exitosamente" 
      }
    };
    
    return titles[reportStep] || { 
      title: "Panel de Reportes", 
      subtitle: "Sistema profesional de gestión de reportes y servicios" 
    };
  }, [reportStep, institucion, ubicacionUnidad]);

  const canShowReports = useMemo(() => {
    return !["en_sitio", "en_espera_firma"].includes(reportStep);
  }, [reportStep]);

  return (
    <div className={`app ${hasTouch ? 'touch-device' : ''}`}>
      <header className="app-header">
        <div className="header-title">
          <h1>{appTitle}</h1>
          <p className="app-subtitle">
            {appSubtitle}
          </p>
        </div>
        <div className="header-right">
          <div className="user-chip">
            <span 
              className="user-avatar"
              style={{ 
                backgroundColor: authUser.avatarColor || '#3b82f6',
                color: '#ffffff'
              }}
            >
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
          
          {reportStep !== "inicial" && reportStep !== "cerrado" && (
            <button
              type="button"
              className="button button-ghost small"
              onClick={handleCancelService}
              disabled={isLoading}
            >
              Cancelar Servicio
            </button>
          )}
          
          <button
            className="button button-text logout-button"
            onClick={onLogout}
            disabled={isLoading}
          >
            Cerrar Sesión
          </button>
        </div>
      </header>

      <main className="app-main">
        {renderServiceFlow()}
        
        {canShowReports && (
          <section className="card card--wide">
            <div className="card-header">
              <div>
                <h2>Histórico de Reportes</h2>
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
                      onChange={(e) => setSearchTerm(sanitizeInput(e.target.value))}
                      maxLength={100}
                    />
                  </label>

                  {distinctUsers.length > 0 && (
                    <label className="field field-inline">
                      <span>Filtrar por usuario</span>
                      <select
                        value={selectedUserFilter}
                        onChange={(e) => setSelectedUserFilter(e.target.value)}
                      >
                        <option value="todos">Todos los usuarios</option>
                        {distinctUsers.map((user) => (
                          <option key={user} value={user}>
                            {user}
                          </option>
                        ))}
                      </select>
                    </label>
                  )}

                  <label className="field field-inline">
                    <span>Ordenar por</span>
                    <select
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value)}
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
                  <div className="empty-state-icon">📊</div>
                  <p>No hay reportes registrados todavía.</p>
                  <p className="empty-state-subtitle">
                    Una vez que cargues archivos o completes servicios, aparecerán listados aquí.
                  </p>
                </div>
              ) : (
                <div className="reports-list">
                  {filteredAndSortedReports.map(report => (
                    <div key={report.id} className="report-item">
                      <div className="report-item-header">
                        <span className="file-icon">
                          {report.tipoReporte === "instalacion" ? "🔧" : 
                           report.tipoReporte === "mantenimiento" ? "🛠️" : "📋"}
                        </span>
                        <span className="report-name">{report.nombre}</span>
                        <span className="report-status" style={{
                          backgroundColor: STATUS_COLORS[report.estatus] || STATUS_COLORS.pendiente
                        }}>
                          {STATUS_OPTIONS.find(s => s.value === report.estatus)?.label}
                        </span>
                      </div>
                      <div className="report-item-meta">
                        <span className="meta-item">
                          <strong>👤</strong> {report.usuario}
                        </span>
                        <span className="meta-item">
                          <strong>📅</strong> {formatDateTime(report.fechaRegistro)}
                        </span>
                        <span className="meta-item">
                          <strong>📍</strong> {report.institucion}
                        </span>
                        <button
                          type="button"
                          className="button button-ghost small"
                          onClick={() => toggleExpand(report.id)}
                          aria-label={expandedId === report.id ? "Ocultar detalles" : "Mostrar detalles"}
                        >
                          {expandedId === report.id ? "Ocultar" : "Detalles"}
                        </button>
                      </div>
                      
                      {expandedId === report.id && <ReportDetails report={report} />}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        )}
      </main>
      
      <footer className="app-footer">
        <div className="footer-content">
          <span className="footer-text">
            © {new Date().getFullYear()} Gleco Medical - Sistema de Gestión de Servicios v2.0
          </span>
          <span className="footer-status">
            {isTracking ? (
              <span className="tracking-active">
                <span className="pulse"></span> GPS Activo
              </span>
            ) : (
              <span className="tracking-inactive">GPS Inactivo</span>
            )}
          </span>
        </div>
      </footer>
    </div>
  );
}

// ==================== COMPONENTE APP PRINCIPAL ====================

function App() {
  const [authUser, setAuthUser] = useState(() => {
    try {
      const savedUser = localStorage.getItem("auth");
      const sessionUser = sessionStorage.getItem("auth");
      
      // Preferir sessionStorage sobre localStorage
      const userData = sessionUser || savedUser;
      
      if (userData) {
        const user = JSON.parse(userData);
        if (user && user.username && user.role) {
          // Validar estructura del usuario
          const validatedUser = {
            userId: user.userId || `user-${Date.now()}`,
            username: user.username.substring(0, 50),
            role: ["ingeniero", "supervisor", "admin"].includes(user.role) ? user.role : "ingeniero",
            token: user.token || "fake-jwt-token",
            avatarColor: user.avatarColor || `#${Math.floor(Math.random() * 16777215).toString(16)}`
          };
          return validatedUser;
        }
      }
    } catch (e) {
      console.error("Error parsing auth data:", e);
      localStorage.removeItem("auth");
      sessionStorage.removeItem("auth");
    }
    return null;
  });

  // Funciones de login/logout
  const handleLogin = (user) => {
    setAuthUser(user);
  };

  const handleLogout = () => {
    localStorage.removeItem("auth");
    sessionStorage.removeItem("auth");
    setAuthUser(null);
  };

  // Para forzar login durante desarrollo, comenta esto:
  // if (!authUser) {
  //   return <LoginScreen onLogin={handleLogin} />;
  // }

  // O mejor, agrega un botón de logout forzado:
  const handleForceLogout = () => {
    localStorage.removeItem("auth");
    sessionStorage.removeItem("auth");
    setAuthUser(null);
  };

  if (!authUser) {
    return <LoginScreen onLogin={handleLogin} />;
  }

  return (
    <>
      {/* Botón de debug para desarrollo */}
      {process.env.NODE_ENV === 'development' && (
        <button 
          onClick={handleForceLogout}
          style={{
            position: 'fixed',
            top: '10px',
            right: '10px',
            zIndex: 1000,
            background: 'red',
            color: 'white',
            padding: '5px 10px',
            borderRadius: '5px',
            border: 'none',
            fontSize: '12px'
          }}
        >
          Debug: Forzar Logout
        </button>
      )}
      
      <MainApp
        authUser={authUser}
        onLogout={handleLogout}
      />
    </>
  );
}

export default App; // <-- Asegúrate de que esta línea existe