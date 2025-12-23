import { useEffect, useState } from "react";
import { obtenerGeolocalizacion } from "../Funciones/geolocalizacion";
import Localizacion from "./Localizacion";

export default function ReportesInicializacion() {
  const [ubicacion, setUbicacion] = useState(null);
  const [destino, setDestino] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    obtenerGeolocalizacion(setUbicacion, setError);
  }, []);

  return (
    <div className="card">
      <h2>Alta de Reporte</h2>

      <Localizacion ubicacion={ubicacion} />

      <input
        placeholder="Dirección destino"
        value={destino}
        onChange={e => setDestino(e.target.value)}
      />

      {error && <p className="error">{error}</p>}

      <button disabled={!ubicacion || !destino}>
        Iniciar Reporte
      </button>
    </div>
  );
}
