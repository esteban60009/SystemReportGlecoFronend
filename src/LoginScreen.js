import React, { useState } from "react";
import "./App.css";

const LoginScreen = ({ onLogin }) => {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("ingeniero");
  const [error, setError] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!username.trim() || !password.trim()) {
      setError("Ingresa usuario y contraseña.");
      return;
    }
    setError("");
    // En producción, aquí se haría la autenticación real
    onLogin({ 
      username: username.trim(), 
      role,
      userId: `user-${Date.now()}`
    });
  };

  return (
    <div className="app login-layout">
      <div className="login-card">
        <header className="app-header login-header">
          <div>
            <h1>Sistema de Reportes Gleco Medical</h1>
            <p className="app-subtitle">
              Sistema profesional de seguimiento y gestión de servicios
            </p>
          </div>
          <span className="badge badge-orange">v2.0</span>
        </header>

        <form className="login-form" onSubmit={handleSubmit}>
          <h2>Autenticación</h2>
          <p className="section-description">
            Ingresa tus credenciales para acceder al sistema.
          </p>

          <label className="field">
            <span>Usuario</span>
            <input
              type="text"
              placeholder="Usuario"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoComplete="username"
            />
          </label>

          <label className="field">
            <span>Contraseña</span>
            <input
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
            />
          </label>

          <label className="field">
            <span>Rol</span>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value)}
            >
              <option value="ingeniero">Ingeniero de Servicio</option>
              <option value="supervisor">Supervisor</option>
              <option value="admin">Administrador</option>
            </select>
          </label>

          {error && <div className="error-message">{error}</div>}

          <button type="submit" className="button button-primary">
            Iniciar Sesión
          </button>
        </form>
      </div>
    </div>
  );
};

export default LoginScreen;