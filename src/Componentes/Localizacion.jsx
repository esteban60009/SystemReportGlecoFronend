export default function Localizacion({ ubicacion }) {
  return (
    <div className="location-box">
      <strong>Ubicación actual</strong>
      <p>{ubicacion?.direccion || "Detectando ubicación..."}</p>
    </div>
  );
}
