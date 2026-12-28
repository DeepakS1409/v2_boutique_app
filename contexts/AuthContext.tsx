import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';

import {
  ApiError,
  fetchAuthenticatedUser,
  loginMobile,
  logoutAuthenticatedUser,
  updateCustomerProfile,
} from '@/services';
import { UpdateProfilePayload } from '@/services/authService';
import { AuthUser, LoginMobilePayload } from '@/types/auth';
import {
  clearStoredToken,
  getStoredToken,
  setStoredToken,
} from '@/utils/authStorage';

interface AuthContextValue {
  user: AuthUser | null;
  token: string | null;
  isAuthenticated: boolean;
  isInitializing: boolean;
  isMutating: boolean;
  login: (payload: LoginMobilePayload) => Promise<AuthUser>;
  logout: () => Promise<void>;
  updateProfile: (payload: UpdateProfilePayload) => Promise<AuthUser>;
  refreshSession: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isInitializing, setIsInitializing] = useState(true);
  const [isMutating, setIsMutating] = useState(false);

  const restoreSession = useCallback(async (signal?: AbortSignal) => {
    try {
      const storedToken = await getStoredToken();
      if (!storedToken) {
        setUser(null);
        setToken(null);
        return;
      }

      const me = await fetchAuthenticatedUser(storedToken, signal);
      if (me.role !== 'customer') {
        await clearStoredToken();
        setUser(null);
        setToken(null);
        return;
      }

      setToken(storedToken);
      setUser(me);
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') return;
      if (
        error instanceof ApiError &&
        (error.status === 401 || error.status === 403)
      ) {
        await clearStoredToken();
      }
      setUser(null);
      setToken(null);
    } finally {
      setIsInitializing(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(() => {
      void restoreSession(controller.signal);
    }, 0);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [restoreSession]);

  const login = useCallback(async (payload: LoginMobilePayload): Promise<AuthUser> => {
    setIsMutating(true);
    try {
      const data = await loginMobile(payload);
      await setStoredToken(data.token);
      setToken(data.token);
      setUser(data.user);
      return data.user;
    } finally {
      setIsMutating(false);
    }
  }, []);

  const logout = useCallback(async () => {
    setIsMutating(true);
    try {
      if (token) {
        await logoutAuthenticatedUser(token).catch(() => {
          // Always clear local session even if server token already expired.
        });
      }
    } finally {
      await clearStoredToken();
      setToken(null);
      setUser(null);
      setIsMutating(false);
    }
  }, [token]);

  const updateProfile = useCallback(
    async (payload: UpdateProfilePayload): Promise<AuthUser> => {
      if (!token) {
        throw new Error('Please sign in to update your profile.');
      }
      setIsMutating(true);
      try {
        const updated = await updateCustomerProfile(token, payload);
        setUser(updated);
        return updated;
      } finally {
        setIsMutating(false);
      }
    },
    [token]
  );

  const refreshSession = useCallback(async () => {
    await restoreSession();
  }, [restoreSession]);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: Boolean(user && token),
        isInitializing,
        isMutating,
        login,
        logout,
        updateProfile,
        refreshSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
