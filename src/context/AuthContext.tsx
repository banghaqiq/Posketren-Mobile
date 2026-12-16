import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  analyticsApi,
  authApi,
  initBackendOrigin,
  registerUnauthorizedHandler,
} from '../services/api';
import { secureStorage } from '../storage/secureStorage';
import { DashboardStats, Operator } from '../types';

export interface PackageCounts {
  active?: number;
  jastip?: number;
  confiscated?: number;
  expired?: number;
}

interface AuthContextType {
  currentUser: Operator | null;
  loadingInitial: boolean;
  packageCounts: PackageCounts;
  loginSuccess: (user: Operator) => void;
  logout: () => Promise<void>;
  refreshCounts: () => Promise<void>;
  syncCountsFromStats: (stats: DashboardStats) => void;
}

const AuthContext = createContext<AuthContextType>({
  currentUser: null,
  loadingInitial: true,
  packageCounts: {},
  loginSuccess: () => {},
  logout: async () => {},
  refreshCounts: async () => {},
  syncCountsFromStats: () => {},
});

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<Operator | null>(null);
  const [loadingInitial, setLoadingInitial] = useState(true);
  const [packageCounts, setPackageCounts] = useState<PackageCounts>({});
  const refreshingRef = useRef(false);

  const syncCountsFromStats = useCallback((stats: DashboardStats) => {
    setPackageCounts({
      active: stats?.kpi?.activePackages ?? 0,
      jastip: stats?.kpi?.jastip ?? 0,
      confiscated: stats?.kpi?.confiscated ?? 0,
      expired: stats?.kpi?.expired ?? 0,
    });
  }, []);

  const refreshCounts = useCallback(async () => {
    if (refreshingRef.current) return;
    refreshingRef.current = true;
    try {
      const stats = await analyticsApi.getStats();
      syncCountsFromStats(stats);
    } catch {
      // Silent refresh error
    } finally {
      refreshingRef.current = false;
    }
  }, [syncCountsFromStats]);

  useEffect(() => {
    registerUnauthorizedHandler(() => {
      setCurrentUser(null);
      setPackageCounts({});
    });
    return () => registerUnauthorizedHandler(null);
  }, []);

  useEffect(() => {
    let active = true;
    const bootstrap = async () => {
      try {
        await initBackendOrigin();
        const token = await secureStorage.getToken();
        if (!token) {
          await secureStorage.clearUser();
          if (active) setCurrentUser(null);
          return;
        }
        // Verify active session against backend; fallback to cached user only on offline network error
        try {
          const res = await authApi.me();
          if (active && res?.user) {
            setCurrentUser(res.user);
          }
        } catch (err: any) {
          if (err?.response?.status === 401 || err?.response?.status === 403) {
            await secureStorage.clearToken();
            await secureStorage.clearUser();
            if (active) setCurrentUser(null);
          } else {
            const cachedUser = await secureStorage.getUser();
            if (active) setCurrentUser(cachedUser);
          }
        }
      } finally {
        if (active) setLoadingInitial(false);
      }
    };
    bootstrap();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!currentUser) return;
    const t = setTimeout(() => {
      void refreshCounts();
    }, 0);
    return () => clearTimeout(t);
  }, [currentUser, refreshCounts]);

  const loginSuccess = useCallback((user: Operator) => {
    setCurrentUser(user);
  }, []);

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } catch {
      await secureStorage.clearToken();
      await secureStorage.clearUser();
    } finally {
      setCurrentUser(null);
      setPackageCounts({});
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        loadingInitial,
        packageCounts,
        loginSuccess,
        logout,
        refreshCounts,
        syncCountsFromStats,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
