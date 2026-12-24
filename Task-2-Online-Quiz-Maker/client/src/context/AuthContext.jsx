import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  api,
  clearStoredToken,
  getStoredToken,
  setStoredToken,
} from '../services/api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => getStoredToken());
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const logout = useCallback(() => {
    clearStoredToken();
    setToken(null);
    setUser(null);
  }, []);

  const refreshUser = useCallback(
    async (explicitToken) => {
      const activeToken = explicitToken ?? getStoredToken();
      if (!activeToken) {
        setUser(null);
        setToken(null);
        setLoading(false);
        return null;
      }

      try {
        const data = await api.get('/api/auth/me', { token: activeToken });
        setToken(activeToken);
        setUser(data.user);
        return data.user;
      } catch (error) {
        if (error.status === 401) {
          logout();
        }
        return null;
      } finally {
        setLoading(false);
      }
    },
    [logout]
  );

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const login = useCallback(
    async ({ email, password }) => {
      const data = await api.post('/api/auth/login', { email, password });
      setStoredToken(data.token);
      setToken(data.token);
      setUser(data.user);
      // Hydrate _count cleanly right after login
      const fullUser = await refreshUser(data.token);
      return fullUser || data.user;
    },
    [refreshUser]
  );

  const register = useCallback(
    async ({ name, email, password }) => {
      const data = await api.post('/api/auth/register', { name, email, password });
      setStoredToken(data.token);
      setToken(data.token);
      setUser(data.user);
      const fullUser = await refreshUser(data.token);
      return fullUser || data.user;
    },
    [refreshUser]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: Boolean(user && token),
        loading,
        login,
        register,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider.');
  }
  return context;
}
