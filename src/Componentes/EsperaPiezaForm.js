import React, { useState } from "react";

function EsperaPiezaForm({ 
  institucion, 
  ubicacionUnidad,
  onProceedToRoute,
  onCancel,
  isMobile 
}) {
  const [piezaInfo, setPiezaInfo] = useState({
    codigo: '',
    descripcion: '',
    proveedor: '',
    fechaEstimada: '',
    observaciones: ''
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!piezaInfo.codigo.trim()) {
      alert("El código de pieza es obligatorio");
      return;
    }
    onProceedToRoute(piezaInfo);
  };

  return (
    <div className="card">
      <div className="card-header-responsive">
        <div>
          <h2>En Espera de Pieza</h2>
          <p className="section-description">
            Registra los detalles de la pieza pendiente para continuar.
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

      <div className="destination-info">
        <div className="destination-content">
          <div className="destination-icon">🏥</div>
          <div>
            <div className="destination-name">{institucion}</div>
            <div className="destination-location">{ubicacionUnidad}</div>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="form-responsive">
        <div className="field-group">
          <div className="field">
            <span>Código de Pieza *</span>
            <input
              type="text"
              placeholder="Ej: PZ-2024-001"
              value={piezaInfo.codigo}
              onChange={(e) => setPiezaInfo({...piezaInfo, codigo: e.target.value})}
              required
            />
          </div>

          <div className="field">
            <span>Descripción</span>
            <input
              type="text"
              placeholder="Ej: Sensor, Válvula, Placa, etc."
              value={piezaInfo.descripcion}
              onChange={(e) => setPiezaInfo({...piezaInfo, descripcion: e.target.value})}
            />
          </div>
        </div>

        <div className="field-group">
          <div className="field">
            <span>Proveedor</span>
            <input
              type="text"
              placeholder="Nombre del proveedor"
              value={piezaInfo.proveedor}
              onChange={(e) => setPiezaInfo({...piezaInfo, proveedor: e.target.value})}
            />
          </div>

          <div className="field">
            <span>Fecha Estimada</span>
            <input
              type="date"
              value={piezaInfo.fechaEstimada}
              onChange={(e) => setPiezaInfo({...piezaInfo, fechaEstimada: e.target.value})}
            />
          </div>
        </div>

        <div className="field">
          <span>Observaciones</span>
          <textarea
            placeholder="Detalles adicionales sobre la pieza pendiente..."
            value={piezaInfo.observaciones}
            onChange={(e) => setPiezaInfo({...piezaInfo, observaciones: e.target.value})}
            rows="3"
          />
        </div>

        <div className="info-notice">
          <div className="notice-icon">ℹ️</div>
          <div className="notice-content">
            <p><strong>Nota:</strong> El servicio permanecerá en "En espera de pieza" hasta que tengas todos los materiales. Procede a "En Ruta" cuando estés listo.</p>
          </div>
        </div>

        <div className="form-actions">
          <button 
            type="submit" 
            className="button button-primary"
          >
            Proceder a "En Ruta"
          </button>
          <button 
            type="button" 
            className="button button-ghost"
            onClick={onCancel}
          >
            Cancelar Servicio
          </button>
        </div>
      </form>
    </div>
  );
}

export default EsperaPiezaForm;