import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiRequest, getStoredToken, setStoredToken } from '../services/api.js';

const AuthContext = createContext(null);

export function getDashboardPath(role) {
  if (role === 'EMPLOYER') return '/employer/dashboard';
  if (role === 'CANDIDATE') return '/candidate/dashboard';
  return '/';
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => getStoredToken());
  const [loading, setLoading] = useState(() => Boolean(getStoredToken()));

  const clearSession = useCallback(() => {
    setStoredToken(null);
    setToken(null);
    setUser(null);
  }, []);

  const refreshUser = useCallback(async () => {
    const savedToken = getStoredToken();
    if (!savedToken) {
      clearSession();
      return null;
    }
    const data = await apiRequest('/api/auth/me');
    setUser(data.user);
    setToken(savedToken);
    return data.user;
  }, [clearSession]);

  const updateUser = useCallback((nextUser) => {
    setUser((prev) => (nextUser ? { ...prev, ...nextUser } : null));
  }, []);

  useEffect(() => {
    let active = true;
    const savedToken = getStoredToken();

    if (!savedToken) {
      setLoading(false);
      return;
    }

    apiRequest('/api/auth/me')
      .then((data) => {
        if (!active) return;
        setUser(data.user);
        setToken(savedToken);
      })
      .catch(() => {
        if (!active) return;
        clearSession();
      })
      .finally(() => {
        if (!active) return;
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [clearSession]);

  const login = useCallback(async (email, password) => {
    const data = await apiRequest('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    setStoredToken(data.token);
    setToken(data.token);
    setUser(data.user);
    return data.user;
  }, []);

  const register = useCallback(async (payload) => {
    const data = await apiRequest('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    setStoredToken(data.token);
    setToken(data.token);
    setUser(data.user);
    return data.user;
  }, []);

  const logout = useCallback(() => {
    clearSession();
  }, [clearSession]);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAuthenticated: Boolean(user),
        login,
        register,
        logout,
        updateUser,
        refreshUser,
        getDashboardPath,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
