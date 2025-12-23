import ReportesInicializacion from "./reportes_inicializacion";

export default function Epanel({ user }) {
  return (
    <div className="panel">
      <h3>Ingeniero: {user.username}</h3>
      <ReportesInicializacion />
    </div>
  );
}
