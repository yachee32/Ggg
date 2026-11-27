import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { api } from "../lib/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [client, setClient] = useState(null);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const data = await api.me();
      setClient(data?.client ?? null);
      setStats(data?.stats ?? null);
    } catch {
      setClient(null);
      setStats(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const syncStats = useCallback(async () => {
    try {
      const data = await api.me();
      setStats(data?.stats ?? null);
      if (data?.client) setClient(data.client);
    } catch {
      /* тихо игнорируем: статистика не критична */
    }
  }, []);

  const login = useCallback(
    async (payload) => {
      const data = await api.login(payload);
      setClient(data.client);
      await syncStats();
      return data.client;
    },
    [syncStats],
  );

  const register = useCallback(
    async (payload) => {
      const data = await api.register(payload);
      setClient(data.client);
      await syncStats();
      return data.client;
    },
    [syncStats],
  );

  const logout = useCallback(async () => {
    try {
      await api.logout();
    } finally {
      setClient(null);
      setStats(null);
    }
  }, []);

  const updateProfile = useCallback(async (payload) => {
    const data = await api.updateProfile(payload);
    setClient(data.client);
    return data.client;
  }, []);

  const value = useMemo(
    () => ({
      client,
      stats,
      loading,
      isAuthenticated: Boolean(client),
      login,
      register,
      logout,
      updateProfile,
      refresh,
      syncStats,
    }),
    [client, stats, loading, login, register, logout, updateProfile, refresh, syncStats],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth должен использоваться внутри AuthProvider");
  return context;
}
