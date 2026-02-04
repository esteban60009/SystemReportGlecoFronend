import React, { useState, useEffect } from "react";
import "./App.css";
import { useResponsive } from './hooks/useResponsive';
import { USER_ROLES, SECURITY } from './constants';
import { sanitizeInput, validateEmail, validatePhoneMX } from './utils';

const LoginScreen = ({ onLogin }) => {
  const { isMobile, isTablet, isDesktop } = useResponsive();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("ingeniero");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [viewportHeight, setViewportHeight] = useState(window.innerHeight);
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [formValid, setFormValid] = useState(false);

  useEffect(() => {
    const handleResize = () => {
      setViewportHeight(window.innerHeight);
    };
    
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Validar formulario en tiempo real
  useEffect(() => {
    const isValid = username.trim().length >= 3 && 
                   password.trim().length >= 3 &&
                   USER_ROLES.some(r => r.value === role);
    setFormValid(isValid);
  }, [username, password, role]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    e.stopPropagation();

    const safeUsername = sanitizeInput(username);
    const safePassword = sanitizeInput(password);

    if (!safeUsername || !safePassword) {
      setError("Ingresa usuario y contraseña válidos.");
      return;
    }

    if (safeUsername.length < 3) {
      setError("El usuario debe tener al menos 3 caracteres.");
      return;
    }

    if (safePassword.length < 3) {
      setError("La contraseña debe tener al menos 3 caracteres.");
      return;
    }

    if (!USER_ROLES.some(r => r.value === role)) {
      setError("Selecciona un rol válido.");
      return;
    }

    setError("");
    setLoading(true);

    // Simular autenticación con delay
    try {
      await new Promise(resolve => setTimeout(resolve, 800));
      
      const user = {
        userId: `user-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        username: safeUsername,
        role,
        token: `token-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        avatarColor: `#${Math.floor(Math.random() * 16777215).toString(16).padStart(6, '0')}`,
        loginTime: new Date().toISOString(),
        permissions: getPermissionsByRole(role)
      };

      // Guardar en localStorage si "Recordarme" está activado
      if (rememberMe) {
        localStorage.setItem("auth", JSON.stringify(user));
      } else {
        sessionStorage.setItem("auth", JSON.stringify(user));
      }

      // También guardar en localStorage para persistencia básica
      localStorage.setItem("lastLogin", new Date().toISOString());
      
      setLoading(false);
      onLogin(user);
      
    } catch (error) {
      console.error("Error en login:", error);
      setError("Error interno del sistema. Intenta nuevamente.");
      setLoading(false);
    }
  };

  const handleDemoLogin = (demoRole = "ingeniero") => {
    const demoUsers = {
      ingeniero: {
        userId: "demo-ing-001",
        username: "Ing. Juan Pérez",
        role: "ingeniero",
        token: "demo-token-ingeniero",
        avatarColor: "#3b82f6",
        loginTime: new Date().toISOString(),
        permissions: getPermissionsByRole("ingeniero")
      },
      supervisor: {
        userId: "demo-sup-001",
        username: "Supervisor Ana López",
        role: "supervisor",
        token: "demo-token-supervisor",
        avatarColor: "#8b5cf6",
        loginTime: new Date().toISOString(),
        permissions: getPermissionsByRole("supervisor")
      },
      admin: {
        userId: "demo-admin-001",
        username: "Admin Carlos Ruiz",
        role: "admin",
        token: "demo-token-admin",
        avatarColor: "#10b981",
        loginTime: new Date().toISOString(),
        permissions: getPermissionsByRole("admin")
      }
    };

    const user = demoUsers[demoRole];
    if (user) {
      localStorage.setItem("auth", JSON.stringify(user));
      localStorage.setItem("lastLogin", new Date().toISOString());
      onLogin(user);
    }
  };

  const getPermissionsByRole = (role) => {
    const permissions = {
      ingeniero: ["create_reports", "view_reports", "gps_tracking", "update_status"],
      supervisor: ["create_reports", "view_reports", "gps_tracking", "update_status", "manage_users", "export_data"],
      admin: ["create_reports", "view_reports", "gps_tracking", "update_status", "manage_users", "export_data", "system_settings", "delete_reports"]
    };
    return permissions[role] || permissions.ingeniero;
  };

  return (
    <div className="app login-layout" style={{ minHeight: `${viewportHeight}px` }}>
      <div className="login-card" style={{
        maxWidth: isMobile ? '90vw' : isTablet ? '75vw' : '500px',
        maxHeight: isMobile ? '90vh' : 'auto',
        overflowY: isMobile ? 'auto' : 'visible',
        WebkitOverflowScrolling: 'touch'
      }}>
        <header className="app-header login-header">
          <div className="header-content">
            <div className="logo-container">
              <div className="logo-icon">🏥</div>
              <div>
                <h1 style={{ fontSize: isMobile ? '1.5rem' : '2rem' }}>
                  Gleco Medical
                </h1>
                <p className="app-subtitle" style={{ fontSize: isMobile ? '0.9rem' : '1rem' }}>
                  Sistema de Gestión de Servicios
                </p>
              </div>
            </div>
            <span className="badge badge-orange">v2.0</span>
          </div>
        </header>

        <form className="login-form" onSubmit={handleSubmit} noValidate>
          <h2 style={{ fontSize: isMobile ? '1.25rem' : '1.5rem' }}>Iniciar Sesión</h2>
          <p className="section-description" style={{ fontSize: isMobile ? '0.9rem' : '1rem' }}>
            Ingresa tus credenciales para acceder al sistema.
          </p>

          <div className="login-fields">
            <label className="field">
              <span>Usuario</span>
              <input
                type="text"
                placeholder="Nombre de usuario"
                value={username}
                onChange={(e) => {
                  const value = e.target.value;
                  setUsername(value);
                  if (error) setError("");
                }}
                autoComplete="username"
                disabled={loading}
                className={isMobile ? "mobile-input" : ""}
                maxLength={SECURITY.maxUsernameLength}
                required
              />
            </label>

            <label className="field">
              <span>Contraseña</span>
              <div className="password-input-container">
                <input
                  type={showPassword ? "text" : "password"}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => {
                    const value = e.target.value;
                    setPassword(value);
                    if (error) setError("");
                  }}
                  autoComplete="current-password"
                  disabled={loading}
                  className={isMobile ? "mobile-input" : ""}
                  maxLength={SECURITY.maxPasswordLength}
                  required
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
                >
                  {showPassword ? "👁️" : "👁️‍🗨️"}
                </button>
              </div>
            </label>

            <label className="field">
              <span>Rol</span>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value)}
                disabled={loading}
                className={isMobile ? "mobile-input" : ""}
                required
              >
                <option value="">Selecciona tu rol</option>
                {USER_ROLES.map((roleOption) => (
                  <option key={roleOption.value} value={roleOption.value}>
                    {roleOption.label}
                  </option>
                ))}
              </select>
            </label>

            <div className="form-options">
              <label className="checkbox-label">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  disabled={loading}
                />
                <span>Recordarme</span>
              </label>
              
              <button
                type="button"
                className="button button-text small"
                onClick={() => {
                  alert('Contacta al administrador para recuperar tu contraseña');
                }}
                disabled={loading}
              >
                ¿Olvidaste tu contraseña?
              </button>
            </div>
          </div>

          {error && (
            <div className="error-message" style={{ marginTop: '1rem' }}>
              <div className="error-icon">⚠️</div>
              <div className="error-content">{error}</div>
            </div>
          )}

          <div className="form-actions" style={{ marginTop: '1.5rem' }}>
            <button
              type="submit"
              className="button button-primary full-width-mobile"
              disabled={loading || !formValid}
              aria-busy={loading}
            >
              {loading ? (
                <>
                  <span className="spinner" style={{ marginRight: '0.5rem' }}></span>
                  Verificando...
                </>
              ) : (
                'Iniciar Sesión'
              )}
            </button>
          </div>

          {/* Acceso rápido para demo */}
          <div className="demo-login-section">
            <div className="demo-separator">
              <span className="separator-text">O ingresa como:</span>
            </div>
            
            <div className="demo-buttons">
              <button
                type="button"
                className="button button-ghost demo-button"
                onClick={() => handleDemoLogin("ingeniero")}
                disabled={loading}
                title="Acceso rápido como Ingeniero"
              >
                <span className="demo-icon">🔧</span>
                <span className="demo-text">Ingeniero</span>
              </button>
              <button
                type="button"
                className="button button-ghost demo-button"
                onClick={() => handleDemoLogin("supervisor")}
                disabled={loading}
                title="Acceso rápido como Supervisor"
              >
                <span className="demo-icon">👨‍💼</span>
                <span className="demo-text">Supervisor</span>
              </button>
              <button
                type="button"
                className="button button-ghost demo-button"
                onClick={() => handleDemoLogin("admin")}
                disabled={loading}
                title="Acceso rápido como Administrador"
              >
                <span className="demo-icon">⚙️</span>
                <span className="demo-text">Administrador</span>
              </button>
            </div>
            
            <p className="demo-notice">
              <small>
                Los usuarios demo tienen acceso limitado. Para acceso completo, usa credenciales reales.
              </small>
            </p>
          </div>
        </form>

        <footer className="login-footer">
          <div className="footer-links">
            <a 
              href="#" 
              className="footer-link"
              onClick={(e) => {
                e.preventDefault();
                alert('Información del sistema:\n\nVersión: 2.0.0\nÚltima actualización: 2024\nSoporte: servicios@glecomedical.com');
              }}
            >
              Acerca del sistema
            </a>
            <span className="separator">•</span>
            <a 
              href="#" 
              className="footer-link"
              onClick={(e) => {
                e.preventDefault();
                alert('Políticas de privacidad y términos de uso');
              }}
            >
              Privacidad
            </a>
            <span className="separator">•</span>
            <a 
              href="mailto:servicios@glecomedical.com" 
              className="footer-link"
            >
              Soporte
            </a>
          </div>
          
          <p className="footer-text">
            <small>
              © {new Date().getFullYear()} Gleco Medical. Todos los derechos reservados.
            </small>
          </p>
          <p className="footer-version">
            <small>Versión 2.0 • Ambiente: {process.env.NODE_ENV === 'development' ? 'Desarrollo' : 'Producción'}</small>
          </p>
          
          {process.env.NODE_ENV === 'development' && (
            <div className="dev-notice">
              <small>Modo desarrollo activado - Características de depuración habilitadas</small>
            </div>
          )}
        </footer>
      </div>
    </div>
  );
};

export default LoginScreen;