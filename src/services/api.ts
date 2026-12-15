import axios, { create as createAxios } from 'axios';
import { DEFAULT_PROD_BACKEND, REQUEST_TIMEOUT_MS } from '../constants/config';
import { secureStorage } from '../storage/secureStorage';
import {
  ActivityLogItem,
  ApiConfigData,
  DashboardStats,
  ManifestItem,
  Operator,
  PackageItem,
  Student,
  WilayahItem,
} from '../types';

let cachedBackendOrigin = DEFAULT_PROD_BACKEND;
let onUnauthorizedCallback: (() => void) | null = null;

export function registerUnauthorizedHandler(cb: (() => void) | null) {
  onUnauthorizedCallback = cb;
}

export function normalizeBackendUrl(rawUrl: string): string {
  let clean = (rawUrl || '').trim();
  if (!clean) return '';
  clean = clean.replace(/\/+$/, '').replace(/\/api$/i, '');
  if (!/^https?:\/\//i.test(clean)) {
    const isLocalIp = /^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(clean);
    clean = `${isLocalIp ? 'http' : 'https'}://${clean}`;
  }
  return clean;
}

export async function initBackendOrigin(): Promise<string> {
  const saved = await secureStorage.getBackendUrl();
  cachedBackendOrigin = saved ? normalizeBackendUrl(saved) : DEFAULT_PROD_BACKEND;
  return cachedBackendOrigin;
}

export function getBackendOrigin(): string {
  return cachedBackendOrigin || DEFAULT_PROD_BACKEND;
}

export function getApiBaseUrl(): string {
  return `${getBackendOrigin()}/api`;
}

export async function setCustomBackendUrl(url: string): Promise<string> {
  const normalized = normalizeBackendUrl(url);
  if (normalized) {
    await secureStorage.setBackendUrl(normalized);
    cachedBackendOrigin = normalized;
  } else {
    await secureStorage.setBackendUrl(null);
    cachedBackendOrigin = DEFAULT_PROD_BACKEND;
  }
  return cachedBackendOrigin;
}

export async function testBackendConnection(
  targetUrl?: string
): Promise<{ ok: boolean; message: string; latencyMs: number }> {
  const start = Date.now();
  const origin = targetUrl ? normalizeBackendUrl(targetUrl) : getBackendOrigin();
  const base = `${origin}/api`;
  try {
    await axios.get(`${base}/health`, { timeout: 10000 });
    return { ok: true, message: 'Terhubung ke server Backend!', latencyMs: Date.now() - start };
  } catch (err: any) {
    if (err?.response) {
      return {
        ok: true,
        message: `Server aktif (HTTP ${err.response.status})`,
        latencyMs: Date.now() - start,
      };
    }
    return {
      ok: false,
      message: err?.message || 'Tidak dapat menjangkau server Backend.',
      latencyMs: Date.now() - start,
    };
  }
}

const api = createAxios({
  baseURL: getApiBaseUrl(),
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: REQUEST_TIMEOUT_MS,
});

api.interceptors.request.use(async (config) => {
  config.baseURL = getApiBaseUrl();
  const token = await secureStorage.getToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const status = error?.response?.status;
    const reqUrl: string = error?.config?.url || '';
    if (status === 401 && !reqUrl.includes('/auth/login')) {
      await secureStorage.clearToken();
      await secureStorage.clearUser();
      if (onUnauthorizedCallback) {
        onUnauthorizedCallback();
      }
    }
    return Promise.reject(error);
  }
);

export const authApi = {
  login: async (username: string, password: string) => {
    const res = await api.post<{ success: boolean; message: string; token: string; user: Operator }>(
      '/auth/login',
      { username, password }
    );
    if (res.data?.token) {
      await secureStorage.setToken(res.data.token);
    }
    if (res.data?.user) {
      await secureStorage.setUser(res.data.user);
    }
    return res.data;
  },

  logout: async () => {
    try {
      await api.post('/auth/logout');
    } finally {
      await secureStorage.clearToken();
      await secureStorage.clearUser();
    }
  },

  me: async () => {
    const res = await api.get<{ success: boolean; user: Operator }>('/auth/me');
    if (res.data?.user) {
      await secureStorage.setUser(res.data.user);
    }
    return res.data;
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
    page?: number;
    limit?: number;
  }) => {
    const res = await api.get<PackageItem[]>('/packages', { params });
    return res.data;
  },

  getOne: async (id: string) => {
    const res = await api.get<PackageItem>(`/packages/${encodeURIComponent(id)}`);
    return res.data;
  },

  getByTrackingNumber: async (code: string) => {
    const res = await api.get<PackageItem[]>('/packages', {
      params: { search: code },
    });
    const items = Array.isArray(res.data) ? res.data : [];
    const match = items.find(
      (p) =>
        p.trackingNumber?.toLowerCase() === code.toLowerCase() ||
        p.id?.toLowerCase() === code.toLowerCase()
    );
    if (match) return match;
    if (items.length > 0) return items[0];
    throw new Error(`Paket dengan kode '${code}' tidak ditemukan`);
  },

  create: async (data: Partial<PackageItem>) => {
    const res = await api.post<PackageItem>('/packages', data);
    return res.data;
  },

  bulkCreate: async (packages: Partial<PackageItem>[]) => {
    const res = await api.post<PackageItem[]>('/packages/bulk', { packages });
    return res.data;
  },

  update: async (id: string, data: Partial<PackageItem>) => {
    const res = await api.put<PackageItem>(`/packages/${encodeURIComponent(id)}`, data);
    return res.data;
  },

  delete: async (id: string) => {
    const res = await api.delete(`/packages/${encodeURIComponent(id)}`);
    return res.data;
  },

  uploadProof: async (id: string, imageDataUrl: string, mimeType: string = 'image/webp') => {
    const normalized = imageDataUrl.startsWith('data:')
      ? imageDataUrl
      : `data:${mimeType};base64,${imageDataUrl}`;
    const res = await api.post(`/packages/${encodeURIComponent(id)}/proof`, {
      image: normalized,
      mimeType,
    });
    return res.data;
  },

  getProofUrl: (id: string) => `${getApiBaseUrl()}/packages/${encodeURIComponent(id)}/proof`,
};

export const studentsApi = {
  getAll: async (paramsOrSearch?: string | { search?: string; wilayah?: string }) => {
    const search =
      typeof paramsOrSearch === 'string' ? paramsOrSearch : paramsOrSearch?.search;
    const wilayahFilter =
      typeof paramsOrSearch === 'object' ? paramsOrSearch?.wilayah : undefined;

    const res = await api.get<Student[]>('/students', {
      params: search ? { search } : undefined,
    });

    if (wilayahFilter && wilayahFilter !== 'all') {
      return res.data.filter((s) => s.wilayah === wilayahFilter);
    }
    return res.data;
  },

  getOne: async (niup: string) => {
    const res = await api.get<Student>(`/students/${encodeURIComponent(niup)}`);
    return res.data;
  },

  create: async (data: Partial<Student>) => {
    const res = await api.post<Student>('/students', data);
    return res.data;
  },

  bulkCreate: async (students: Partial<Student>[]) => {
    const res = await api.post<{ success: boolean; count: number }>('/students/bulk', {
      students,
    });
    return res.data;
  },

  update: async (niup: string, data: Partial<Student>) => {
    const res = await api.put<Student>(`/students/${encodeURIComponent(niup)}`, data);
    return res.data;
  },

  delete: async (niup: string) => {
    const res = await api.delete(`/students/${encodeURIComponent(niup)}`);
    return res.data;
  },
};

export const operatorsApi = {
  getAll: async () => {
    const res = await api.get<Operator[]>('/operators');
    return res.data;
  },

  create: async (data: {
    username: string;
    password: string;
    name: string;
    role: string;
    wilayah?: string;
    photo?: string;
  }) => {
    const res = await api.post<Operator>('/operators', data);
    return res.data;
  },

  update: async (
    id: string,
    data: {
      username?: string;
      password?: string;
      name?: string;
      role?: string;
      wilayah?: string;
      photo?: string;
    }
  ) => {
    const res = await api.put<Operator>(`/operators/${encodeURIComponent(id)}`, data);
    return res.data;
  },

  unlock: async (id: string) => {
    const res = await api.put(`/operators/${encodeURIComponent(id)}/unlock`);
    return res.data;
  },

  delete: async (id: string) => {
    const res = await api.delete(`/operators/${encodeURIComponent(id)}`);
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
  getAll: async () => {
    const res = await api.get<ManifestItem[]>('/manifests');
    return res.data;
  },

  create: async (data: {
    packageId?: string;
    packageIds?: string[];
    notes?: string;
    rackLocation?: string;
    status?: string;
  }) => {
    const res = await api.post<ManifestItem>('/manifests', data);
    return res.data;
  },
};

export const logsApi = {
  getAll: async (page: number = 1, limit: number = 20, type?: string) => {
    const res = await api.get<{
      data: ActivityLogItem[];
      meta: { total: number; page: number; limit: number; totalPages: number };
    }>('/logs', {
      params: { page, limit, type },
    });
    return res.data;
  },

  cleanup: async (days?: number, all?: boolean) => {
    const res = await api.delete<{ success: boolean; deleted: number; message?: string }>(
      '/logs/cleanup',
      { params: { days, all: all ? 'true' : undefined } }
    );
    return res.data;
  },
};

export const configApi = {
  get: async () => {
    const res = await api.get<ApiConfigData>('/config');
    return res.data;
  },

  update: async (data: Partial<ApiConfigData>) => {
    const res = await api.put<ApiConfigData>('/config', data);
    return res.data;
  },

  triggerCron: async () => {
    const res = await api.get<{
      status: string;
      message: string;
      syncedAt: string;
      recordsUpdated: number;
    }>('/cron');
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
};

export default api;
