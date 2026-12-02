import { createContext, useContext, useEffect, useState } from 'react';
import { apiRequest } from '../api/client.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  async function refreshUser() {
    const token = localStorage.getItem('trusttask_token');
    if (!token) {
      setUser(null);
      setLoading(false);
      return null;
    }
    try {
      const data = await apiRequest('/auth/me');
      setUser(data.user);
      return data.user;
    } catch {
      localStorage.removeItem('trusttask_token');
      setUser(null);
      return null;
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    refreshUser();
  }, []);

  async function login(email, password) {
    const data = await apiRequest('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    localStorage.setItem('trusttask_token', data.token);
    setUser(data.user);
    return data.user;
  }

  async function register(payload) {
    const data = await apiRequest('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    localStorage.setItem('trusttask_token', data.token);
    setUser(data.user);
    return data.user;
  }

  async function switchRole(role) {
    const data = await apiRequest('/auth/role', {
      method: 'PATCH',
      body: JSON.stringify({ role }),
    });
    localStorage.setItem('trusttask_token', data.token);
    setUser(data.user);
    return data.user;
  }

  async function topUpWallet(amount) {
    const data = await apiRequest('/auth/wallet/topup', {
      method: 'POST',
      body: JSON.stringify({ amount }),
    });
    setUser(data.user);
    return data.user;
  }

  function logout() {
    localStorage.removeItem('trusttask_token');
    setUser(null);
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        register,
        logout,
        switchRole,
        topUpWallet,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
