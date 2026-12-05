import axios from 'axios';
import {
  PackageItem,
  Student,
  Operator,
  ActivityLogItem,
  ApiConfigData,
  DashboardStats,
  ManifestItem,
  WilayahItem,
} from '../types';

export type { WilayahItem };

const DEFAULT_PROD_BACKEND = 'https://posketren-backend-production.up.railway.app';

export const normalizeBackendUrl = (rawUrl: string): string => {
  let clean = (rawUrl || '').trim();
  if (!clean) return '';
  // Remove trailing slashes and optional trailing /api
  clean = clean.replace(/\/+$/, '').replace(/\/api$/i, '');
  if (!/^https?:\/\//i.test(clean)) {
    const isLocalIp = /^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(clean);
    clean = `${isLocalIp ? 'http' : 'https'}://${clean}`;
  }
  return clean;
};

export const getBackendOrigin = (): string => {
  if (typeof window !== 'undefined') {
    const customUrl = localStorage.getItem('posketren_backend_url');
    if (customUrl && customUrl.trim()) {
      return normalizeBackendUrl(customUrl);
    }
  }
  if (process.env.NEXT_PUBLIC_BACKEND_URL) {
    return normalizeBackendUrl(process.env.NEXT_PUBLIC_BACKEND_URL);
  }
  // If running inside Capacitor native APK/iOS WebView, never use relative '/api'
  if (typeof window !== 'undefined') {
    const origin = window.location.origin;
    const isCapacitorNative =
      origin === 'https://localhost' ||
      origin === 'http://localhost' ||
      origin.startsWith('capacitor://') ||
      origin.startsWith('file://');
    if (isCapacitorNative) {
      return DEFAULT_PROD_BACKEND;
    }
  }
  return '';
};

export const getApiBaseUrl = (): string => {
  const origin = getBackendOrigin();
  return origin ? `${origin}/api` : '/api';
};

export const setCustomBackendUrl = (url: string) => {
  if (typeof window !== 'undefined') {
    const normalized = normalizeBackendUrl(url);
    if (normalized) {
      localStorage.setItem('posketren_backend_url', normalized);
    } else {
      localStorage.removeItem('posketren_backend_url');
    }
  }
};

export const testBackendConnection = async (targetUrl?: string): Promise<{ ok: boolean; message: string; latencyMs: number }> => {
  const start = Date.now();
  const base = targetUrl ? `${normalizeBackendUrl(targetUrl)}/api` : getApiBaseUrl();
  try {
    await axios.get(`${base}/health`, { timeout: 10000 });
    return { ok: true, message: 'Terhubung ke server Backend!', latencyMs: Date.now() - start };
  } catch (err: any) {
    // Even 401/404 from NestJS proves the backend server is reachable
    if (err.response) {
      return { ok: true, message: `Server aktif (HTTP ${err.response.status})`, latencyMs: Date.now() - start };
    }
    return {
      ok: false,
      message: err.message || 'Tidak dapat menjangkau server Backend. Periksa URL atau koneksi internet.',
      latencyMs: Date.now() - start,
    };
  }
};

const api = axios.create({
  baseURL: getApiBaseUrl(),
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 20000,
});

api.interceptors.request.use((config) => {
  config.baseURL = getApiBaseUrl();
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('posketren_access_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

export const authApi = {
  login: async (username: string, password: string) => {
    const res = await api.post('/auth/login', { username, password });
    if (typeof window !== 'undefined') {
      if (res.data?.user) {
        localStorage.setItem('posketren_user', JSON.stringify(res.data.user));
      }
      if (res.data?.token) {
        localStorage.setItem('posketren_access_token', res.data.token);
      }
    }
    return res.data;
  },
  logout: async () => {
    try {
      await api.post('/auth/logout');
    } finally {
      if (typeof window !== 'undefined') {
        localStorage.removeItem('posketren_user');
        localStorage.removeItem('posketren_access_token');
      }
    }
  },
  me: async () => {
    const res = await api.get('/auth/me');
    return res.data;
  },
  getCurrentUser: (): Operator | null => {
    if (typeof window === 'undefined') return null;
    try {
      const saved = localStorage.getItem('posketren_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  },
};

export const packagesApi = {
  getAll: async (params?: {
    search?: string;
    status?: string;
    type?: string;
    courier?: string;
    wilayah?: string;
    startDate?: string;
    endDate?: string;
  }) => {
    const res = await api.get<PackageItem[]>('/packages', { params });
    return res.data;
  },
  getOne: async (id: string) => {
    const res = await api.get<PackageItem>(`/packages/${id}`);
    return res.data;
  },
  getByTrackingNumber: async (code: string) => {
    const res = await api.get<PackageItem[] | PackageItem>('/packages', {
      params: { search: code },
    });
    const items = Array.isArray(res.data) ? res.data : [res.data];
    const match = items.find(
      (p) =>
        (p.trackingNumber && p.trackingNumber.toLowerCase() === code.toLowerCase()) ||
        (p.tracking_number && p.tracking_number.toLowerCase() === code.toLowerCase()) ||
        p.id === code
    );
    if (!match && items.length > 0) return items[0];
    if (!match) throw new Error('Paket tidak ditemukan');
    return match;
  },
  create: async (data: Partial<PackageItem>, operatorName?: string) => {
    const res = await api.post<PackageItem>('/packages', data, {
      params: { operatorName },
    });
    return res.data;
  },
  bulkCreate: async (data: Partial<PackageItem>[], operatorName?: string) => {
    const res = await api.post<PackageItem[]>('/packages/bulk', data, {
      params: { operatorName },
    });
    return res.data;
  },
  update: async (
    id: string,
    data: Partial<PackageItem>,
    operatorName?: string
  ) => {
    const res = await api.put<PackageItem>(`/packages/${id}`, data, {
      params: { operatorName },
    });
    return res.data;
  },
  delete: async (id: string, operatorName?: string) => {
    const res = await api.delete(`/packages/${id}`, {
      params: { operatorName },
    });
    return res.data;
  },
  saveProof: async (
    id: string,
    imageData: string,
    mimeType: string = 'image/webp'
  ) => {
    const res = await api.post(`/packages/${id}/proof`, {
      image: imageData,
      mimeType,
    });
    return res.data;
  },
  uploadProof: async (id: string, image: string, mimeType: string = 'image/webp') => {
    const res = await api.post(`/packages/${id}/proof`, {
      imageData: image,
      image,
      mimeType,
    });
    return res.data;
  },
};

export const studentsApi = {
  getAll: async (paramsOrSearch?: any) => {
    const search =
      typeof paramsOrSearch === 'string'
        ? paramsOrSearch
        : paramsOrSearch?.search;
    const res = await api.get<Student[]>('/students', {
      params: { search },
    });
    return res.data;
  },
  getOne: async (niup: string) => {
    const res = await api.get<Student>(`/students/${niup}`);
    return res.data;
  },
  create: async (data: Partial<Student>) => {
    const res = await api.post<Student>('/students', data);
    return res.data;
  },
  bulkCreate: async (data: Partial<Student>[]) => {
    const res = await api.post<Student[]>('/students/bulk', data);
    return res.data;
  },
  update: async (idOrNiup: string, data: Partial<Student>) => {
    const res = await api.put<Student>(`/students/${idOrNiup}`, data);
    return res.data;
  },
  delete: async (idOrNiup: string) => {
    const res = await api.delete(`/students/${idOrNiup}`);
    return res.data;
  },
};

export const operatorsApi = {
  getAll: async () => {
    const res = await api.get<Operator[]>('/operators');
    return res.data;
  },
  create: async (data: any) => {
    const res = await api.post<Operator>('/operators', data);
    return res.data;
  },
  update: async (id: string, data: any) => {
    const res = await api.put<Operator>(`/operators/${id}`, data);
    return res.data;
  },
  delete: async (id: string) => {
    const res = await api.delete(`/operators/${id}`);
    return res.data;
  },
};

export const analyticsApi = {
  getStats: async () => {
    const res = await api.get<DashboardStats>('/analytics');
    return res.data;
  },
};

export const manifestsApi = {
  getAll: async (wilayah?: string) => {
    const res = await api.get<ManifestItem[]>('/manifests', {
      params: { wilayah },
    });
    return res.data;
  },
  create: async (data: any) => {
    const res = await api.post<ManifestItem>('/manifests', data);
    return res.data;
  },
};

export const logsApi = {
  getAll: async (page: number = 1, limit: number = 20, type?: string) => {
    const res = await api.get<{ data: ActivityLogItem[]; meta: any }>('/logs', {
      params: { page, limit, type },
    });
    return res.data;
  },
  create: async (data: {
    type: string;
    title: string;
    description: string;
    operator?: string;
  }) => {
    const res = await api.post('/logs', data);
    return res.data;
  },
};

export const configApi = {
  get: async () => {
    const res = await api.get<ApiConfigData>('/config');
    return res.data;
  },
  update: async (data: any) => {
    const res = await api.put<ApiConfigData>('/config', data);
    return res.data;
  },
  triggerCron: async () => {
    const res = await api.get('/cron');
    return res.data;
  },
};

export const wilayahApi = {
  getAll: async () => {
    const res = await api.get<WilayahItem[]>('/wilayah');
    return res.data;
  },
  getNames: async () => {
    const res = await api.get<string[]>('/wilayah/names');
    return res.data;
  },
};

export const printerApi = {
  getStatus: async () => {
    const res = await api.get<{
      connected: boolean;
      name: string;
      port: string;
      isDefault: boolean;
      driverName?: string;
      message?: string;
    }>('/printer/status');
    return res.data;
  },
  testPrint: async () => {
    const res = await api.post<{ success: boolean; message: string }>('/printer/test-print');
    return res.data;
  },
  printLabel: async (data: any) => {
    try {
      const res = await api.post('/printer/print-label', data);
      return res.data;
    } catch {
      return { success: false };
    }
  },
};

export default api;
