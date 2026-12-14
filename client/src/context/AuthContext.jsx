import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    try {
      const token = localStorage.getItem('token');
      if (token) {
        const response = await api.get('/api/auth/profile');
        setUser(response.data.data.user);
      } else {
        const stored = localStorage.getItem('user');
        if (stored) setUser(JSON.parse(stored));
      }
    } catch (error) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
    } finally {
      setLoading(false);
    }
  };

  const persistSession = (token, userData) => {
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(userData));
    setUser(userData);
  };

  const login = async (credentials) => {
    const response = await api.post('/api/auth/login', credentials);
    const { token, user: userData, requiresTwoFactor, userId } = response.data.data;

    if (requiresTwoFactor) {
      return { requiresTwoFactor: true, userId, twoFactorCode: response.data.data.twoFactorCode };
    }

    persistSession(token, userData);
    return { requiresTwoFactor: false };
  };

  const verifyTwoFactor = async (userId, token) => {
    const response = await api.post('/api/auth/2fa/verify-login', { userId, token });
    const { token: jwtToken, user: userData } = response.data.data;
    persistSession(jwtToken, userData);
  };

  const logout = async () => {
    try {
      await api.post('/api/auth/logout');
    } catch (error) {
      // Ignore logout errors — session is cleared locally regardless
    } finally {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      setUser(null);
    }
  };

  const register = async (userData) => {
    const response = await api.post('/api/auth/register', userData);
    return response.data;
  };

  const value = {
    user,
    loading,
    login,
    verifyTwoFactor,
    logout,
    register,
    checkAuth,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
