import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { authApi } from '../api/services.js';
import { tokenStorage } from '../lib/tokenStorage.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => tokenStorage.getUser());
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(Boolean(tokenStorage.getAccess()));

  const clearSession = useCallback(() => {
    tokenStorage.clear();
    setUser(null);
    setProfile(null);
  }, []);

  // Verify the stored session on load so a stale or revoked token is caught early.
  useEffect(() => {
    if (!tokenStorage.getAccess()) {
      setLoading(false);
      return;
    }
    authApi
      .me()
      .then(({ user, profile }) => {
        tokenStorage.save({ user });
        setUser(user);
        setProfile(profile);
      })
      .catch(clearSession)
      .finally(() => setLoading(false));
  }, [clearSession]);

  // Global logout triggered by the API client on an unrecoverable 401.
  useEffect(() => {
    const onLogout = () => clearSession();
    window.addEventListener('auth:logout', onLogout);
    return () => window.removeEventListener('auth:logout', onLogout);
  }, [clearSession]);

  const persist = useCallback((data) => {
    tokenStorage.save({ accessToken: data.accessToken, refreshToken: data.refreshToken, user: data.user });
    setUser(data.user);
    setProfile(data.profile ?? null);
    return data.user;
  }, []);

  const login = useCallback((email, password) => authApi.login({ email, password }).then(persist), [persist]);

  const register = useCallback((payload) => authApi.register(payload).then(persist), [persist]);

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } finally {
      clearSession();
    }
  }, [clearSession]);

  const value = useMemo(
    () => ({ user, profile, loading, login, register, logout, isAuthenticated: Boolean(user) }),
    [user, profile, loading, login, register, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
