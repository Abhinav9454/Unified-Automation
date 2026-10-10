import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import api from '../services/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try {
      const stored = localStorage.getItem('user');
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  });
  const [accessToken, setAccessToken] = useState(() => localStorage.getItem('accessToken'));
  const [refreshToken, setRefreshToken] = useState(() => localStorage.getItem('refreshToken'));
  const [isLoading, setIsLoading] = useState(true);

  const fetchCurrentUser = useCallback(async () => {
    const token = localStorage.getItem('accessToken');
    if (!token) {
      setUser(null);
      setIsLoading(false);
      return null;
    }

    try {
      const response = await api.get('/auth/me');
      const profile = response.data?.data || response.data;
      setUser(profile);
      localStorage.setItem('user', JSON.stringify(profile));
      return profile;
    } catch {
      setUser(null);
      localStorage.removeItem('user');
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCurrentUser();
  }, [fetchCurrentUser]);

  const login = async (credentials) => {
    const response = await api.post('/auth/login', credentials);
    const envelope = response.data;
    const data = envelope?.data || envelope;

    const { accessToken: access, refreshToken: refresh, user: initialUser } = data;

    localStorage.setItem('accessToken', access);
    if (refresh) localStorage.setItem('refreshToken', refresh);
    setAccessToken(access);
    setRefreshToken(refresh);

    // Fetch /api/auth/me to fully hydrate context
    let profile = initialUser;
    try {
      const meResponse = await api.get('/auth/me', {
        headers: { Authorization: `Bearer ${access}` },
      });
      profile = meResponse.data?.data || meResponse.data || initialUser;
    } catch {
      profile = initialUser;
    }

    setUser(profile);
    localStorage.setItem('user', JSON.stringify(profile));
    return profile;
  };

  const logout = () => {
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('user');
    setAccessToken(null);
    setRefreshToken(null);
    setUser(null);
    if (typeof window !== 'undefined') {
      window.location.href = '/login';
    }
  };

  const isVerified = user?.isVerified === true;
  const isAuthenticated = Boolean(accessToken && user);

  return (
    <AuthContext.Provider
      value={{
        user,
        accessToken,
        refreshToken,
        isAuthenticated,
        isVerified,
        isLoading,
        login,
        logout,
        fetchCurrentUser,
        setUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

// Protected Route Component
export const RequireAuth = ({ children, adminOnly = false }) => {
  const { isAuthenticated, isLoading, user } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div style={{ display: 'flex', height: '100vh', justifyContent: 'center', alignItems: 'center' }}>
        <div
          style={{
            width: 36,
            height: 36,
            border: '3px solid #cbd5e1',
            borderTopColor: '#2563eb',
            borderRadius: '50%',
            animation: 'spin 0.8s linear infinite',
          }}
        />
      </div>
    );
  }

  if (!isAuthenticated) {
    const next = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/login?next=${next}`} replace />;
  }

  if (adminOnly && (!user?.roles || !user.roles.includes('ROLE_ADMIN'))) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
};

// Verified Badge: show "✓ Verified" ONLY when user.isVerified === true, else NOTHING ("nato kuch nhi dikhega")
export const VerifiedBadge = ({ user: targetUser }) => {
  const { user: currentUser } = useAuth();
  const u = targetUser || currentUser;

  if (u?.isVerified === true) {
    return (
      <span
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '4px',
          padding: '2px 8px',
          fontSize: '12px',
          fontWeight: 600,
          color: '#059669',
          backgroundColor: '#ecfdf5',
          border: '1px solid #a7f3d0',
          borderRadius: '9999px',
        }}
      >
        ✓ Verified
      </span>
    );
  }

  return null; // nato kuch nhi dikhega
};

export default AuthContext;
