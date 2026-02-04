import React, { useState } from "react";
import { STATUS_OPTIONS, EQUIPMENT_TYPES, REPORT_TYPES } from "../constants";
import { formatDateTime } from "../utils";

function ReportDetails({ report, onStatusChange }) {
  const [newStatus, setNewStatus] = useState(report.estatus);
  
  const calcularDuracion = (fechaInicio, fechaFin = null) => {
    const inicio = new Date(fechaInicio);
    const fin = fechaFin ? new Date(fechaFin) : new Date();
    
    const diffMs = fin - inicio;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);
    
    if (diffDays > 0) {
      return `${diffDays}d ${diffHours % 24}h`;
    } else if (diffHours > 0) {
      return `${diffHours}h ${diffMins % 60}m`;
    } else {
      return `${diffMins}m`;
    }
  };

  return (
    <div className="report-details">
      <div className="details-grid">
        <div className="detail-section">
          <h4 className="detail-title">📋 Información del Servicio</h4>
          <div className="detail-row">
            <span className="detail-label">Institución:</span>
            <span className="detail-value">{report.institucion || "No especificada"}</span>
          </div>
          <div className="detail-row">
            <span className="detail-label">Ubicación:</span>
            <span className="detail-value">{report.ubicacionUnidad || "No especificada"}</span>
          </div>
          <div className="detail-row">
            <span className="detail-label">Tipo de Equipo:</span>
            <span className="detail-value">
              {EQUIPMENT_TYPES.find(e => e.value === report.tipoEquipo)?.label || "General"}
            </span>
          </div>
          <div className="detail-row">
            <span className="detail-label">Tipo de Servicio:</span>
            <span className="detail-value">
              {REPORT_TYPES.find(r => r.value === report.tipoReporte)?.label || "Instalación"}
            </span>
          </div>
        </div>
        
        <div className="detail-section">
          <h4 className="detail-title">📍 Información de Ubicación</h4>
          <div className="detail-row">
            <span className="detail-label">Destino:</span>
            <span className="detail-value">
              {report.latDestino && report.lngDestino 
                ? `${report.latDestino.toFixed(6)}, ${report.lngDestino.toFixed(6)}`
                : "No registrada"}
            </span>
          </div>
          <div className="detail-row">
            <span className="detail-label">Radio de llegada:</span>
            <span className="detail-value">{report.radioDestino || 100} m</span>
          </div>
          <div className="detail-row">
            <span className="detail-label">Ubicación inicio:</span>
            <span className="detail-value">
              {report.ubicacionInicio?.address || "No registrada"}
            </span>
          </div>
        </div>
        
        <div className="detail-section">
          <h4 className="detail-title">⏰ Información de Tiempo</h4>
          <div className="detail-row">
            <span className="detail-label">Fecha de Registro:</span>
            <span className="detail-value">{formatDateTime(report.fechaRegistro)}</span>
          </div>
          <div className="detail-row">
            <span className="detail-label">Fecha de Completado:</span>
            <span className="detail-value">
              {report.fechaCompletado ? formatDateTime(report.fechaCompletado) : "En proceso"}
            </span>
          </div>
          <div className="detail-row">
            <span className="detail-label">Duración:</span>
            <span className="detail-value">
              {calcularDuracion(report.fechaRegistro, report.fechaCompletado)}
            </span>
          </div>
        </div>
        
        {report.piezaInfo && (
          <div className="detail-section">
            <h4 className="detail-title">🔧 Información de Pieza Pendiente</h4>
            <div className="detail-row">
              <span className="detail-label">Código:</span>
              <span className="detail-value">{report.piezaInfo.codigo}</span>
            </div>
            <div className="detail-row">
              <span className="detail-label">Descripción:</span>
              <span className="detail-value">{report.piezaInfo.descripcion}</span>
            </div>
            <div className="detail-row">
              <span className="detail-label">Proveedor:</span>
              <span className="detail-value">{report.piezaInfo.proveedor}</span>
            </div>
            <div className="detail-row">
              <span className="detail-label">Fecha Estimada:</span>
              <span className="detail-value">{report.piezaInfo.fechaEstimada}</span>
            </div>
          </div>
        )}
        
        <div className="detail-section full-width">
          <h4 className="detail-title">⚙️ Cambiar Estado del Servicio</h4>
          <div className="status-change-container">
            <select
              value={newStatus}
              onChange={(e) => setNewStatus(e.target.value)}
              className="status-select"
            >
              {STATUS_OPTIONS.map(status => (
                <option key={status.value} value={status.value}>
                  {status.label}
                </option>
              ))}
            </select>
            <button
              type="button"
              className="button button-primary small"
              onClick={() => {
                if (onStatusChange) {
                  onStatusChange(report.id, newStatus);
                }
                alert(`Estado cambiado a: ${STATUS_OPTIONS.find(s => s.value === newStatus)?.label}`);
              }}
              disabled={newStatus === report.estatus}
            >
              Actualizar Estado
            </button>
          </div>
          <small className="detail-note">
            <em>Nota: Esto es para pruebas. En producción, los estados cambian automáticamente.</em>
          </small>
        </div>
      </div>
    </div>
  );
}

export default ReportDetails;