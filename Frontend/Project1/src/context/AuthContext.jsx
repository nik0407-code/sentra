import { createContext, useCallback, useEffect, useMemo, useState } from 'react';
import authService from '../services/authService';
import { STORAGE_KEYS } from '../utils/constants';

// eslint-disable-next-line react-refresh/only-export-components
export const AuthContext = createContext(null);

function normalizeUser(rawUser) {
  if (!rawUser) return null;
  const resolvedId = rawUser.id || rawUser._id || '';
  return {
    ...rawUser,
    id: resolvedId,
    _id: rawUser._id || resolvedId,
  };
}

function getStoredUser() {
  try {
    const savedToken = localStorage.getItem(STORAGE_KEYS.TOKEN);
    const savedUser = localStorage.getItem(STORAGE_KEYS.USER);
    return savedToken && savedUser ? normalizeUser(JSON.parse(savedUser)) : null;
  } catch {
    localStorage.removeItem(STORAGE_KEYS.TOKEN);
    localStorage.removeItem(STORAGE_KEYS.USER);
    return null;
  }
}

function getStoredToken() {
  try {
    const savedToken = localStorage.getItem(STORAGE_KEYS.TOKEN);
    const savedUser = localStorage.getItem(STORAGE_KEYS.USER);
    return savedToken && savedUser ? savedToken : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(getStoredUser);
  const [token, setToken] = useState(getStoredToken);
  const [loading, setLoading] = useState(false);
  const [sessionChecking, setSessionChecking] = useState(() => Boolean(getStoredToken()));

  const setSession = useCallback((userData, authToken) => {
    const normalized = normalizeUser(userData);
    setUser(normalized);
    setToken(authToken || null);

    if (authToken) {
      localStorage.setItem(STORAGE_KEYS.TOKEN, authToken);
    }
    if (normalized) {
      localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(normalized));
    }
  }, []);

  const logout = useCallback(() => {
    setUser(null);
    setToken(null);
    setSessionChecking(false);
    localStorage.removeItem(STORAGE_KEYS.TOKEN);
    localStorage.removeItem(STORAGE_KEYS.USER);
  }, []);

  const verifyCurrentSession = useCallback(async () => {
    const savedToken = localStorage.getItem(STORAGE_KEYS.TOKEN);
    if (!savedToken) {
      setSessionChecking(false);
      return false;
    }

    try {
      const data = await authService.verifySession();
      if (data?.valid && data?.user) {
        setSession(data.user, savedToken);
        return true;
      }
      return false;
    } catch (error) {
      if (error?.response?.status === 401) {
        logout();
      }
      return false;
    } finally {
      setSessionChecking(false);
    }
  }, [logout, setSession]);

  // Listen for unauthorized 401 responses from any API call
  useEffect(() => {
    const handleUnauthorized = () => {
      logout();
    };
    window.addEventListener('sentra:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('sentra:unauthorized', handleUnauthorized);
  }, [logout]);

  // Verify stored session on initial page load / browser refresh
  useEffect(() => {
    const savedToken = localStorage.getItem(STORAGE_KEYS.TOKEN);
    if (!savedToken) return undefined;

    let active = true;
    authService
      .verifySession()
      .then((data) => {
        if (active && data?.valid && data?.user) {
          setSession(data.user, savedToken);
        }
      })
      .catch((error) => {
        if (active && error?.response?.status === 401) {
          logout();
        }
      })
      .finally(() => {
        if (active) {
          setSessionChecking(false);
        }
      });

    return () => {
      active = false;
    };
  }, [logout, setSession]);

  // Re-validate session when tab regains focus/visibility or periodically while authenticated
  useEffect(() => {
    if (!token) return undefined;

    const handleFocusOrVisible = () => {
      if (document.visibilityState === 'visible') {
        verifyCurrentSession();
      }
    };

    window.addEventListener('focus', handleFocusOrVisible);
    document.addEventListener('visibilitychange', handleFocusOrVisible);

    const intervalId = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        verifyCurrentSession();
      }
    }, 10000);

    return () => {
      window.removeEventListener('focus', handleFocusOrVisible);
      document.removeEventListener('visibilitychange', handleFocusOrVisible);
      window.clearInterval(intervalId);
    };
  }, [token, verifyCurrentSession]);

  const login = useCallback(
    async (credentials) => {
      setLoading(true);
      try {
        const data = await authService.login(credentials);
        setSession(data.user, data.token);
        setSessionChecking(false);
        return data;
      } finally {
        setLoading(false);
      }
    },
    [setSession]
  );

  const register = useCallback(async (payload) => {
    setLoading(true);
    try {
      return await authService.register(payload);
    } finally {
      setLoading(false);
    }
  }, []);

  const updateUser = useCallback((updatedUser) => {
    const normalized = normalizeUser(updatedUser);
    setUser(normalized);
    if (normalized) {
      localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(normalized));
    }
  }, []);

  const value = useMemo(
    () => ({
      user,
      token,
      loading,
      sessionChecking,
      isAuthenticated: Boolean(user && token),
      login,
      register,
      logout,
      updateUser,
      setSession,
      verifyCurrentSession,
    }),
    [
      user,
      token,
      loading,
      sessionChecking,
      login,
      register,
      logout,
      updateUser,
      setSession,
      verifyCurrentSession,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
