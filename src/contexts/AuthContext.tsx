import React, { createContext, useContext, useEffect, useState } from 'react';
import { authApi } from '../api/endpoints';
import { clearTokens, getAccessToken, getRefreshToken, saveTokens } from '../api/client';

export interface AuthUser {
  id: string;
  email: string;
  role: 'patient' | 'clinician' | 'admin';
  patient?: {
    id: string;
    fullName: string;
    city?: string;
    bloodType?: string;
    dob?: string;
    gender?: string;
    allergies?: string[];
    chronicConditions?: string[];
    medications?: string[];
  };
  clinician?: {
    id: string;
    fullName: string;
    specialty: string;
    facilityName: string;
    city?: string;
    consultationFee: number;
    rating: number;
  };
}

export interface RegisterPayload {
  email: string;
  password: string;
  role: 'patient' | 'clinician';
  fullName: string;
  city?: string;
  gender?: string;
  dob?: string;
  specialty?: string;
  facilityName?: string;
}

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (payload: RegisterPayload) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = async () => {
    try {
      const token = await getAccessToken();
      if (!token) {
        setUser(null);
        return;
      }
      const res = await authApi.me();
      setUser(res.data);
    } catch {
      await clearTokens();
      setUser(null);
    }
  };

  useEffect(() => {
    refreshUser().finally(() => setLoading(false));
  }, []);

  const login = async (email: string, password: string) => {
    const res = await authApi.login(email.trim(), password);
    const access = res.data?.accessToken || res.data?.access_token;
    const refresh = res.data?.refreshToken || res.data?.refresh_token;
    if (!access) throw new Error('Invalid authentication response');
    await saveTokens(access, refresh);
    const me = await authApi.me();
    setUser(me.data);
  };

  const register = async (payload: RegisterPayload) => {
    const res = await authApi.register(payload);
    let access = res.data?.accessToken || res.data?.access_token;
    let refresh = res.data?.refreshToken || res.data?.refresh_token;
    if (!access) {
      // Match Web LoginPage behavior: auto-login right after register
      const loginRes = await authApi.login(payload.email.trim(), payload.password);
      access = loginRes.data?.accessToken || loginRes.data?.access_token;
      refresh = loginRes.data?.refreshToken || loginRes.data?.refresh_token;
    }
    if (!access) throw new Error('Account created, please sign in.');
    await saveTokens(access, refresh);
    const me = await authApi.me();
    setUser(me.data);
  };

  const logout = async () => {
    try {
      const refresh = await getRefreshToken();
      if (refresh) await authApi.logout(refresh);
    } catch {
      // ignore network errors on sign out
    }
    await clearTokens();
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
