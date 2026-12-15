import * as SecureStore from 'expo-secure-store';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Operator } from '../types';

const KEYS = {
  ACCESS_TOKEN: 'posketren_access_token',
  USER_PROFILE: 'posketren_user',
  BACKEND_URL: 'posketren_backend_url',
  THEME: 'posketren_theme',
} as const;

const SECURE_OPTS: SecureStore.SecureStoreOptions = {
  keychainAccessible: SecureStore.WHEN_UNLOCKED,
};

export const secureStorage = {
  async getToken(): Promise<string | null> {
    try {
      return await SecureStore.getItemAsync(KEYS.ACCESS_TOKEN, SECURE_OPTS);
    } catch {
      return null;
    }
  },

  async setToken(token: string): Promise<void> {
    await SecureStore.setItemAsync(KEYS.ACCESS_TOKEN, token, SECURE_OPTS);
  },

  async clearToken(): Promise<void> {
    try {
      await SecureStore.deleteItemAsync(KEYS.ACCESS_TOKEN, SECURE_OPTS);
    } catch {
      // Ignore if item does not exist
    }
  },

  async getUser(): Promise<Operator | null> {
    try {
      const raw = await AsyncStorage.getItem(KEYS.USER_PROFILE);
      return raw ? (JSON.parse(raw) as Operator) : null;
    } catch {
      return null;
    }
  },

  async setUser(user: Operator): Promise<void> {
    await AsyncStorage.setItem(KEYS.USER_PROFILE, JSON.stringify(user));
  },

  async clearUser(): Promise<void> {
    await AsyncStorage.removeItem(KEYS.USER_PROFILE);
  },

  async getBackendUrl(): Promise<string | null> {
    try {
      return await AsyncStorage.getItem(KEYS.BACKEND_URL);
    } catch {
      return null;
    }
  },

  async setBackendUrl(url: string | null): Promise<void> {
    if (url && url.trim()) {
      await AsyncStorage.setItem(KEYS.BACKEND_URL, url.trim());
    } else {
      await AsyncStorage.removeItem(KEYS.BACKEND_URL);
    }
  },

  async getTheme(): Promise<'light' | 'dark' | null> {
    try {
      const val = await AsyncStorage.getItem(KEYS.THEME);
      return val === 'light' || val === 'dark' ? val : null;
    } catch {
      return null;
    }
  },

  async setTheme(theme: 'light' | 'dark'): Promise<void> {
    await AsyncStorage.setItem(KEYS.THEME, theme);
  },
};
