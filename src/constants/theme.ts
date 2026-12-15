export interface AppPalette {
  mode: 'light' | 'dark';
  background: string;
  surface: string;
  surfaceSecondary: string;
  text: string;
  textSecondary: string;
  textMuted: string;
  border: string;
  primary: string;
  primaryDark: string;
  primarySoft: string;
  success: string;
  successSoft: string;
  warning: string;
  warningSoft: string;
  danger: string;
  dangerSoft: string;
  orange: string;
  orangeSoft: string;
  indigo: string;
  indigoSoft: string;
}

export const LIGHT_PALETTE: AppPalette = {
  mode: 'light',
  background: '#f8fafc',
  surface: '#ffffff',
  surfaceSecondary: '#f1f5f9',
  text: '#0f172a',
  textSecondary: '#334155',
  textMuted: '#64748b',
  border: '#e2e8f0',
  primary: '#2563eb',
  primaryDark: '#1e3a8a',
  primarySoft: '#eff6ff',
  success: '#10b981',
  successSoft: '#ecfdf5',
  warning: '#f59e0b',
  warningSoft: '#fffbeb',
  danger: '#ef4444',
  dangerSoft: '#fef2f2',
  orange: '#f97316',
  orangeSoft: '#fff7ed',
  indigo: '#4f46e5',
  indigoSoft: '#eef2ff',
};

export const DARK_PALETTE: AppPalette = {
  mode: 'dark',
  background: '#0b1120',
  surface: '#111827',
  surfaceSecondary: '#1e293b',
  text: '#f8fafc',
  textSecondary: '#cbd5e1',
  textMuted: '#94a3b8',
  border: '#1f2937',
  primary: '#3b82f6',
  primaryDark: '#1d4ed8',
  primarySoft: '#172554',
  success: '#10b981',
  successSoft: '#064e3b',
  warning: '#f59e0b',
  warningSoft: '#451a03',
  danger: '#ef4444',
  dangerSoft: '#450a0a',
  orange: '#f97316',
  orangeSoft: '#431407',
  indigo: '#6366f1',
  indigoSoft: '#1e1b4b',
};

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  touchMin: 44,
};

export const RADIUS = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  full: 9999,
};
