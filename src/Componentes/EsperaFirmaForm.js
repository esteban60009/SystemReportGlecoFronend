import React, { useState } from "react";

function EsperaFirmaForm({ 
  institucion, 
  ubicacionUnidad,
  onComplete,
  onCancel 
}) {
  const [firmaInfo, setFirmaInfo] = useState({
    personaContacto: '',
    telefono: '',
    email: '',
    motivoPendiente: '',
    fechaSeguimiento: ''
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!firmaInfo.personaContacto.trim()) {
      alert("La persona de contacto es obligatoria");
      return;
    }
    onComplete(firmaInfo);
  };

  return (
    <div className="card">
      <div className="card-header-responsive">
        <div>
          <h2>En Espera de Firma</h2>
          <p className="section-description">
            Registra la información para seguimiento de la firma pendiente.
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
          <div className="destination-icon">📋</div>
          <div>
            <div className="destination-name">{institucion}</div>
            <div className="destination-location">{ubicacionUnidad}</div>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="form-responsive">
        <div className="field-group">
          <div className="field">
            <span>Persona de Contacto *</span>
            <input
              type="text"
              placeholder="Nombre de quien firmará"
              value={firmaInfo.personaContacto}
              onChange={(e) => setFirmaInfo({...firmaInfo, personaContacto: e.target.value})}
              required
            />
          </div>

          <div className="field">
            <span>Teléfono</span>
            <input
              type="tel"
              placeholder="Número de contacto"
              value={firmaInfo.telefono}
              onChange={(e) => setFirmaInfo({...firmaInfo, telefono: e.target.value})}
            />
          </div>
        </div>

        <div className="field-group">
          <div className="field">
            <span>Email</span>
            <input
              type="email"
              placeholder="correo@ejemplo.com"
              value={firmaInfo.email}
              onChange={(e) => setFirmaInfo({...firmaInfo, email: e.target.value})}
            />
          </div>

          <div className="field">
            <span>Fecha de Seguimiento</span>
            <input
              type="date"
              value={firmaInfo.fechaSeguimiento}
              onChange={(e) => setFirmaInfo({...firmaInfo, fechaSeguimiento: e.target.value})}
            />
          </div>
        </div>

        <div className="field">
          <span>Motivo de Firma Pendiente</span>
          <select
            value={firmaInfo.motivoPendiente}
            onChange={(e) => setFirmaInfo({...firmaInfo, motivoPendiente: e.target.value})}
          >
            <option value="">Selecciona un motivo</option>
            <option value="persona_ausente">Persona autorizada ausente</option>
            <option value="documentacion_pendiente">Documentación pendiente</option>
            <option value="revision_legal">Revisión legal requerida</option>
            <option value="otro">Otro motivo</option>
          </select>
        </div>

        <div className="info-notice">
          <div className="notice-icon">📋</div>
          <div className="notice-content">
            <p><strong>Importante:</strong> El reporte permanecerá en este estado hasta obtener la firma. Puedes marcar como "Cerrado" si la firma se gestionará por otro medio.</p>
          </div>
        </div>

        <div className="form-actions">
          <button 
            type="submit" 
            className="button button-primary"
          >
            Marcar como Cerrado
          </button>
          <button 
            type="button" 
            className="button button-ghost"
            onClick={onCancel}
          >
            Volver a "En Sitio"
          </button>
        </div>
      </form>
    </div>
  );
}

export default EsperaFirmaForm;