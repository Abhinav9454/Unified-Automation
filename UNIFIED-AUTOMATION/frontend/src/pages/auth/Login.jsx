import React, { useState } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { useAuth, VerifiedBadge } from '../../context/AuthContext';

export default function Login() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const nextParam = searchParams.get('next') || searchParams.get('from') || '/dashboard';

  const { login, user } = useAuth();

  const [username, setUsername] = useState(searchParams.get('demo') === 'true' ? 'admin' : '');
  const [password, setPassword] = useState(searchParams.get('demo') === 'true' ? 'admin123' : '');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [toastMessage, setToastMessage] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!username.trim() || !password) {
      setErrorMessage('Please enter both username and password.');
      return;
    }

    setLoading(true);
    setErrorMessage('');
    setToastMessage('');

    try {
      await login({ username: username.trim(), password });
      setToastMessage('Login successful');
      setTimeout(() => {
        navigate(nextParam, { replace: true });
      }, 300);
    } catch (err) {
      // Extract clean error message from response envelope, never leaking raw stack
      const cleanMessage =
        err.response?.data?.message ||
        (err.response?.status === 429
          ? 'Too many failed login attempts. Please wait 15 minutes.'
          : err.response?.status === 403
          ? 'Account disabled'
          : err.response?.status === 401
          ? 'Invalid credentials'
          : err.message || 'Login failed. Please try again.');

      setErrorMessage(cleanMessage);
      setToastMessage(cleanMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleQuickFill = () => {
    setUsername('admin');
    setPassword('admin123');
    setErrorMessage('');
  };

  return (
    <div style={styles.container}>
      {toastMessage && (
        <div style={errorMessage ? styles.toastError : styles.toastSuccess}>
          {toastMessage}
        </div>
      )}

      <div style={styles.card}>
        <div style={styles.header}>
          <div style={styles.iconContainer}>
            <span style={{ fontSize: 24 }}>⚡</span>
          </div>
          <h2 style={styles.title}>Unified Automation</h2>
          <p style={styles.subtitle}>Sign in to access your workflow workspace</p>
        </div>

        {errorMessage && (
          <div style={styles.alertError}>
            <span style={{ marginRight: 8 }}>⚠️</span>
            <span>{errorMessage}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} style={styles.form}>
          <div style={styles.fieldGroup}>
            <label style={styles.label} htmlFor="username">Username or Email</label>
            <input
              id="username"
              type="text"
              autoComplete="username"
              required
              disabled={loading}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="e.g. admin or name@company.com"
              style={styles.input}
            />
          </div>

          <div style={styles.fieldGroup}>
            <label style={styles.label} htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              autoComplete="current-password"
              required
              disabled={loading}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              style={styles.input}
            />
          </div>

          <div style={styles.quickFillRow}>
            <span style={styles.quickFillText}>Default Admin:</span>
            <button
              type="button"
              onClick={handleQuickFill}
              style={styles.quickFillButton}
              disabled={loading}
            >
              admin / admin123
            </button>
          </div>

          <button
            type="submit"
            disabled={loading}
            style={{
              ...styles.submitButton,
              opacity: loading ? 0.7 : 1,
              cursor: loading ? 'not-allowed' : 'pointer',
            }}
          >
            {loading ? (
              <span style={styles.loadingContent}>
                <span style={styles.spinner} />
                <span>Signing in...</span>
              </span>
            ) : (
              'Sign In to Workspace'
            )}
          </button>
        </form>

        <div style={styles.footerLinks}>
          <Link to="/register" style={styles.link}>Create workspace</Link>
          <span style={{ color: '#94a3b8' }}>•</span>
          <Link to="/forgot-password" style={styles.link}>Forgot password?</Link>
        </div>

        {user && (
          <div style={styles.sessionStatus}>
            <span style={{ fontSize: 13, color: '#64748b' }}>Active user: {user.username}</span>
            <VerifiedBadge user={user} />
          </div>
        )}
      </div>
    </div>
  );
}

const styles = {
  container: {
    minHeight: '100vh',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)',
    padding: '24px',
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
  },
  card: {
    width: '100%',
    maxWidth: '420px',
    backgroundColor: '#ffffff',
    borderRadius: '16px',
    boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.3), 0 8px 10px -6px rgba(0, 0, 0, 0.2)',
    padding: '32px',
    boxSizing: 'border-box',
  },
  header: {
    textAlign: 'center',
    marginBottom: '24px',
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: '12px',
    background: 'linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  title: {
    margin: '0 0 6px 0',
    fontSize: '22px',
    fontWeight: 700,
    color: '#0f172a',
  },
  subtitle: {
    margin: 0,
    fontSize: '14px',
    color: '#64748b',
  },
  alertError: {
    display: 'flex',
    alignItems: 'center',
    padding: '12px 14px',
    marginBottom: '20px',
    backgroundColor: '#fef2f2',
    border: '1px solid #fecaca',
    borderRadius: '8px',
    color: '#b91c1c',
    fontSize: '13px',
    lineHeight: '1.4',
  },
  toastError: {
    position: 'fixed',
    top: 24,
    right: 24,
    zIndex: 9999,
    padding: '12px 20px',
    backgroundColor: '#ef4444',
    color: '#ffffff',
    borderRadius: '8px',
    fontWeight: 500,
    fontSize: '14px',
    boxShadow: '0 10px 15px -3px rgba(0,0,0,0.2)',
  },
  toastSuccess: {
    position: 'fixed',
    top: 24,
    right: 24,
    zIndex: 9999,
    padding: '12px 20px',
    backgroundColor: '#10b981',
    color: '#ffffff',
    borderRadius: '8px',
    fontWeight: 500,
    fontSize: '14px',
    boxShadow: '0 10px 15px -3px rgba(0,0,0,0.2)',
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: '18px',
  },
  fieldGroup: {
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
  },
  label: {
    fontSize: '13px',
    fontWeight: 600,
    color: '#334155',
  },
  input: {
    padding: '10px 14px',
    fontSize: '14px',
    border: '1px solid #cbd5e1',
    borderRadius: '8px',
    outline: 'none',
    transition: 'border-color 0.2s',
    boxSizing: 'border-box',
  },
  quickFillRow: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    fontSize: '12px',
    color: '#64748b',
    marginTop: -4,
  },
  quickFillText: {
    fontSize: '12px',
  },
  quickFillButton: {
    background: '#eff6ff',
    border: '1px solid #bfdbfe',
    color: '#1d4ed8',
    borderRadius: '6px',
    padding: '3px 8px',
    fontSize: '12px',
    fontWeight: 600,
    cursor: 'pointer',
  },
  submitButton: {
    width: '100%',
    padding: '12px',
    background: 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)',
    color: '#ffffff',
    border: 'none',
    borderRadius: '8px',
    fontSize: '15px',
    fontWeight: 600,
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 4,
    boxShadow: '0 4px 6px -1px rgba(37, 99, 235, 0.25)',
  },
  loadingContent: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '8px',
  },
  spinner: {
    width: '14px',
    height: '14px',
    border: '2px solid rgba(255, 255, 255, 0.4)',
    borderTopColor: '#ffffff',
    borderRadius: '50%',
    animation: 'spin 0.6s linear infinite',
  },
  footerLinks: {
    display: 'flex',
    justifyContent: 'center',
    gap: '12px',
    marginTop: '24px',
    fontSize: '13px',
  },
  link: {
    color: '#2563eb',
    textDecoration: 'none',
    fontWeight: 500,
  },
  sessionStatus: {
    marginTop: '20px',
    paddingTop: '16px',
    borderTop: '1px solid #f1f5f9',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
};
