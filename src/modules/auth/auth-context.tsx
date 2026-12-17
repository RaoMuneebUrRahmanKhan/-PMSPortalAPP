import React, { createContext, useContext, useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { apiRequest, setOnSessionExpired } from '@/services/api-client';
import { registerForPushNotificationsAsync } from '@/services/notifications';
import { TokenStorage } from '@/services/token-storage';

interface AuthContextValue {
  isReady: boolean;
  isAuthenticated: boolean;
  hasSeenOnboarding: boolean;
  completeOnboarding: () => Promise<void>;
  signInWithTokens: (accessToken: string, refreshToken: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [isReady, setIsReady] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [hasSeenOnboarding, setHasSeenOnboarding] = useState(true);
  const queryClient = useQueryClient();

  useEffect(() => {
    setOnSessionExpired(() => {
      setIsAuthenticated(false);
      queryClient.clear();
    });

    (async () => {
      const [token, seen] = await Promise.all([
        TokenStorage.getAccessToken(),
        TokenStorage.hasSeenOnboarding(),
      ]);
      setIsAuthenticated(Boolean(token));
      setHasSeenOnboarding(seen);
      setIsReady(true);

      if (token) {
        registerForPushNotificationsAsync().catch(() => {});
      }
    })();
  }, [queryClient]);

  const completeOnboarding = async () => {
    await TokenStorage.markOnboardingSeen();
    setHasSeenOnboarding(true);
  };

  const signInWithTokens = async (accessToken: string, refreshToken: string) => {
    await TokenStorage.saveTokens(accessToken, refreshToken);
    setIsAuthenticated(true);
    registerForPushNotificationsAsync().catch(() => {});
  };

  const signOut = async () => {
    try {
      await apiRequest('/api/mobile/v1/auth/logout', { method: 'POST' });
    } catch {
      // Ignore network errors during logout
    } finally {
      await TokenStorage.clearTokens();
      queryClient.clear();
      setIsAuthenticated(false);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        isReady,
        isAuthenticated,
        hasSeenOnboarding,
        completeOnboarding,
        signInWithTokens,
        signOut,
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
