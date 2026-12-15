import * as SecureStore from 'expo-secure-store';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { secureStorage } from '../storage/secureStorage';
import { normalizeBackendUrl, packagesApi } from '../services/api';

jest.mock('expo-secure-store', () => ({
  WHEN_UNLOCKED: 1,
  getItemAsync: jest.fn(),
  setItemAsync: jest.fn(),
  deleteItemAsync: jest.fn(),
}));

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
}));

describe('Secure Storage & URL Normalization', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('stores JWT access token exclusively in SecureStore, never AsyncStorage', async () => {
    await secureStorage.setToken('jwt-secret-token-xyz');

    expect(SecureStore.setItemAsync).toHaveBeenCalledWith(
      'posketren_access_token',
      'jwt-secret-token-xyz',
      expect.objectContaining({ keychainAccessible: SecureStore.WHEN_UNLOCKED })
    );
    expect(AsyncStorage.setItem).not.toHaveBeenCalled();
  });

  it('clears JWT access token from SecureStore on logout/401', async () => {
    await secureStorage.clearToken();
    expect(SecureStore.deleteItemAsync).toHaveBeenCalledWith(
      'posketren_access_token',
      expect.any(Object)
    );
  });

  it('normalizes backend URLs properly without trailing /api or slash', () => {
    expect(normalizeBackendUrl('https://api.example.com/api/')).toBe('https://api.example.com');
    expect(normalizeBackendUrl('192.168.1.10:8080/api')).toBe('http://192.168.1.10:8080');
    expect(normalizeBackendUrl('posketren.nuruljadid.app')).toBe('https://posketren.nuruljadid.app');
    expect(packagesApi.getProofUrl('PKG-1')).toContain('/api/packages/PKG-1/proof');
  });
});
