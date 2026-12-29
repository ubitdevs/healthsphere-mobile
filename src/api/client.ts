import axios from 'axios';
import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

export const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_URL ||
  'https://healthsphere-api-production.up.railway.app/api/v1';

const ACCESS_KEY = 'hs_access_token';
const REFRESH_KEY = 'hs_refresh_token';

const memoryStore: Record<string, string> = {};

export async function saveTokens(accessToken: string, refreshToken?: string) {
  memoryStore[ACCESS_KEY] = accessToken;
  if (refreshToken) memoryStore[REFRESH_KEY] = refreshToken;
  if (Platform.OS !== 'web') {
    try {
      await SecureStore.setItemAsync(ACCESS_KEY, accessToken);
      if (refreshToken) await SecureStore.setItemAsync(REFRESH_KEY, refreshToken);
    } catch {
      // fallback to memory store
    }
  } else if (typeof localStorage !== 'undefined') {
    localStorage.setItem(ACCESS_KEY, accessToken);
    if (refreshToken) localStorage.setItem(REFRESH_KEY, refreshToken);
  }
}

export async function getAccessToken(): Promise<string | null> {
  if (memoryStore[ACCESS_KEY]) return memoryStore[ACCESS_KEY];
  if (Platform.OS !== 'web') {
    try {
      const val = await SecureStore.getItemAsync(ACCESS_KEY);
      if (val) memoryStore[ACCESS_KEY] = val;
      return val;
    } catch {
      return null;
    }
  }
  return typeof localStorage !== 'undefined' ? localStorage.getItem(ACCESS_KEY) : null;
}

export async function getRefreshToken(): Promise<string | null> {
  if (memoryStore[REFRESH_KEY]) return memoryStore[REFRESH_KEY];
  if (Platform.OS !== 'web') {
    try {
      return await SecureStore.getItemAsync(REFRESH_KEY);
    } catch {
      return null;
    }
  }
  return typeof localStorage !== 'undefined' ? localStorage.getItem(REFRESH_KEY) : null;
}

export async function clearTokens() {
  delete memoryStore[ACCESS_KEY];
  delete memoryStore[REFRESH_KEY];
  if (Platform.OS !== 'web') {
    try {
      await SecureStore.deleteItemAsync(ACCESS_KEY);
      await SecureStore.deleteItemAsync(REFRESH_KEY);
    } catch {
      // ignore
    }
  } else if (typeof localStorage !== 'undefined') {
    localStorage.removeItem(ACCESS_KEY);
    localStorage.removeItem(REFRESH_KEY);
  }
}

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use(async (config) => {
  const token = await getAccessToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config;
    if (error.response?.status === 401 && original && !original._retry) {
      original._retry = true;
      const refresh = await getRefreshToken();
      if (refresh) {
        try {
          const r = await axios.post(`${API_BASE_URL}/auth/refresh`, { refreshToken: refresh });
          const nextAccess = r.data?.accessToken || r.data?.access_token;
          const nextRefresh = r.data?.refreshToken || r.data?.refresh_token;
          if (nextAccess) {
            await saveTokens(nextAccess, nextRefresh);
            original.headers.Authorization = `Bearer ${nextAccess}`;
            return api(original);
          }
        } catch {
          await clearTokens();
        }
      }
    }
    return Promise.reject(error);
  },
);
