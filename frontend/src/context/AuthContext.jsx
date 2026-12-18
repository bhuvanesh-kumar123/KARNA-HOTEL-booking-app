import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('karna_user') || 'null');
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(true);

  const persist = useCallback((token, nextUser) => {
    if (token) localStorage.setItem('karna_token', token);
    if (nextUser) localStorage.setItem('karna_user', JSON.stringify(nextUser));
    setUser(nextUser);
  }, []);

  useEffect(() => {
    const handleUnauthorized = () => setUser(null);
    window.addEventListener('karna:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('karna:unauthorized', handleUnauthorized);
  }, []);

  useEffect(() => {
    const token = localStorage.getItem('karna_token');
    if (!token) {
      setLoading(false);
      return;
    }
    api
      .get('/auth/me')
      .then(({ data }) => {
        persist(token, data.data.user);
      })
      .catch(() => {
        localStorage.removeItem('karna_token');
        localStorage.removeItem('karna_user');
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, [persist]);

  const login = useCallback(
    async (email, password) => {
      const { data } = await api.post('/auth/login', { email, password });
      persist(data.data.token, data.data.user);
      return data.data.user;
    },
    [persist]
  );

  const register = useCallback(
    async (payload) => {
      const { data } = await api.post('/auth/register', payload);
      persist(data.data.token, data.data.user);
      return data.data.user;
    },
    [persist]
  );

  const logout = useCallback(async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // ignore network errors on logout
    }
    localStorage.removeItem('karna_token');
    localStorage.removeItem('karna_user');
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({
      user,
      loading,
      isAuthenticated: Boolean(user),
      isAdmin: ['admin', 'super_admin'].includes(user?.role),
      isSuperAdmin: user?.role === 'super_admin',
      isKitchen: ['kitchen_staff', 'admin', 'super_admin'].includes(user?.role),
      login,
      register,
      logout,
      setUser,
    }),
    [user, loading, login, register, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
