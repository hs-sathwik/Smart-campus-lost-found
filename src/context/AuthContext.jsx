import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { apiRequest, getToken, setToken } from '../services/apiClient.js';
import { User } from '../models/User.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [resetToken, setResetToken] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('mode') === 'reset' ? params.get('token') : null;
  });

  const loadProfile = useCallback(async () => {
    if (!getToken()) {
      setProfile(null);
      return null;
    }
    try {
      const res = await apiRequest('/api/auth/me');
      if (!res.profile) setToken(null);
      setProfile(res.profile);
      return res.profile;
    } catch (err) {
      console.error('Failed to load user profile:', err.message);
      setProfile(null);
      return null;
    }
  }, []);

  useEffect(() => {
    loadProfile().finally(() => setLoading(false));

    // Event-driven: keep sign-in and sign-out in step across browser tabs
    const handleStorage = () => loadProfile();
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, [loadProfile]);

  const startSession = (res) => {
    setToken(res.token);
    setProfile(res.profile);
    return { session: { token: res.token }, user: res.profile };
  };

  const signUp = async (form) => {
    const { email, password, full_name, role, department, campus_id, phone } = form;
    const res = await apiRequest('/api/auth/register', {
      method: 'POST',
      body: { email, password, full_name, role, department, campus_id, phone },
    });
    return startSession(res);
  };

  const signIn = async ({ email, password }) => {
    const res = await apiRequest('/api/auth/login', { method: 'POST', body: { email, password } });
    return startSession(res);
  };

  const signOut = async () => {
    try {
      await apiRequest('/api/auth/logout', { method: 'POST' });
    } finally {
      setToken(null);
      setProfile(null);
      setResetToken(null);
    }
  };

  const resetPassword = async (email) => {
    await apiRequest('/api/auth/forgot-password', { method: 'POST', body: { email } });
  };

  const updatePassword = async (newPassword) => {
    const res = await apiRequest('/api/auth/update-password', {
      method: 'POST',
      body: { password: newPassword, reset_token: resetToken || undefined },
    });
    startSession(res);
    setResetToken(null);
  };

  const updateProfile = async (updates) => {
    const res = await apiRequest('/api/profile', { method: 'PATCH', body: updates, requireAuth: true });
    setProfile(res.profile);
    return res.profile;
  };

  const userModel = useMemo(
    () => (profile ? new User(profile) : null),
    [profile]
  );

  const value = {
    authUser: profile,
    profile,
    userModel,
    loading,
    isAuthenticated: Boolean(profile),
    isAdmin: Boolean(userModel?.isAdmin()),
    isPasswordRecovery: Boolean(resetToken),
    signUp,
    signIn,
    signOut,
    resetPassword,
    updatePassword,
    updateProfile,
    refreshProfile: loadProfile,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
