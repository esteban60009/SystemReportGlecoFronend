
import React, { useState, useEffect } from "react";
import "./App.css";
import { useResponsive } from './Funciones/useResponsive';

const LoginScreen = ({ onLogin }) => {
  const { isMobile, isTablet, isDesktop } = useResponsive();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("ingeniero");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [viewportHeight, setViewportHeight] = useState(window.innerHeight);

  useEffect(() => {
    const handleResize = () => {
      setViewportHeight(window.innerHeight);
    };
    
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const sanitizeInput = (input) => {
    if (typeof input !== 'string') return '';
    return input
      .trim()
      .replace(/[<>]/g, '')
      .substring(0, 50);
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    const safeUsername = sanitizeInput(username);
    const safePassword = sanitizeInput(password);

    if (!safeUsername || !safePassword) {
      setError("Ingresa usuario y contraseña válidos.");
      return;
    }

    if (safePassword.length < 3) {
      setError("La contraseña debe tener al menos 3 caracteres.");
      return;
    }

    setError("");
    setLoading(true);

    const user = {
      userId: `user-${Date.now()}`,
      username: safeUsername,
      role,
      token: "fake-jwt-token"
    };

    localStorage.setItem("auth", JSON.stringify(user));

    setTimeout(() => {
      setLoading(false);
      onLogin(user);
    }, 500);
  };

  return (
    <div className="app login-layout" style={{ minHeight: `${viewportHeight}px` }}>
      <div className="login-card" style={{
        maxHeight: isMobile ? '90vh' : 'auto',
        overflowY: isMobile ? 'auto' : 'visible',
        WebkitOverflowScrolling: 'touch'
      }}>
        <header className="app-header login-header">
          <div>
            <h1 style={{ fontSize: isMobile ? '1.5rem' : '2rem' }}>
              Sistema de Reportes Gleco Medical
            </h1>
            <p className="app-subtitle" style={{ fontSize: isMobile ? '0.9rem' : '1rem' }}>
              Sistema profesional de seguimiento y gestión de servicios
            </p>
          </div>
          <span className="badge badge-orange">v2.0</span>
        </header>

        <form className="login-form" onSubmit={handleSubmit} noValidate>
          <h2 style={{ fontSize: isMobile ? '1.25rem' : '1.5rem' }}>Autenticación</h2>
          <p className="section-description" style={{ fontSize: isMobile ? '0.9rem' : '1rem' }}>
            Ingresa tus credenciales para acceder al sistema.
          </p>

          <div className="login-fields">
            <label className="field">
              <span>Usuario</span>
              <input
                type="text"
                placeholder="Usuario"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoComplete="username"
                disabled={loading}
                className={isMobile ? "mobile-input" : ""}
                maxLength={50}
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
                disabled={loading}
                className={isMobile ? "mobile-input" : ""}
                maxLength={50}
              />
            </label>

            <label className="field">
              <span>Rol</span>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value)}
                disabled={loading}
                className={isMobile ? "mobile-select" : ""}
              >
                <option value="ingeniero">Ingeniero de Servicio</option>
                <option value="supervisor">Supervisor</option>
                <option value="admin">Administrador</option>
              </select>
            </label>
          </div>

          {error && <div className="error-message">{error}</div>}

          <div className="login-actions">
            <button
              type="submit"
              className="button button-primary"
              disabled={loading}
              style={{
                width: isMobile ? '100%' : 'auto',
                padding: isMobile ? '14px 20px' : '12px 24px',
                fontSize: isMobile ? '16px' : '14px'
              }}
            >
              {loading ? "Validando..." : "Iniciar Sesión"}
            </button>
          </div>
          
          {isMobile && (
            <div className="mobile-login-note">
              <p style={{ fontSize: '12px', color: '#6b7280', textAlign: 'center', marginTop: '20px' }}>
                Desplaza hacia arriba si no ves todos los campos
              </p>
            </div>
          )}
        </form>
      </div>
    </div>
  );
};

export default LoginScreen;