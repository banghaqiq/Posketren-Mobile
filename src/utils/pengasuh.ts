import { PackageItem } from '../types';

export function isKeluargaPengasuh(pkg: PackageItem | null | undefined): boolean {
  if (!pkg) return false;
  const name = (pkg.recipientName || '').toLowerCase();
  const id = (pkg.recipientId || '').toUpperCase();
  const wilayah = (pkg.wilayah || '').toLowerCase();
  const daerah = (pkg.daerah || '').toLowerCase();

  return (
    id === 'PENGASUH' ||
    name.includes('pengasuh') ||
    name.includes('dzurriyah') ||
    name.includes('[keluarga pengasuh]') ||
    wilayah.includes('pengasuh') ||
    wilayah.includes('dzurriyah') ||
    daerah.includes('kasepuhan')
  );
}

export function getStatusLabel(status: string): string {
  switch (status) {
    case 'diterima_petugas':
      return 'Di Pos Paket';
    case 'diterima_pengurus':
      return 'Di Pengurus Asrama';
    case 'telah_diantarkan':
    case 'telah_diterima':
      return 'Telah Diterima';
    case 'disita':
      return 'Disita Keamanan';
    case 'dilepaskan':
      return 'Dilepaskan';
    case 'kadaluarsa':
      return 'Kadaluarsa (RTS)';
    case 'dikembalikan':
      return 'Dikembalikan (RTS)';
    case 'paket_anonim':
      return 'Paket Anonim';
    default:
      return status;
  }
}

const UPPERCASE_WORDS = new Set(['KH.', 'H.', 'HJ.', 'UST.', 'NY.', 'R.', 'M.', 'S.PD', 'S.AG', 'NIUP', 'RTS', 'J&T', 'JNE', 'ID']);

export function formatTitleCase(value?: string | null): string {
  const raw = (value || '').trim();
  if (!raw) return '';
  return raw
    .split(/\s+/)
    .map((word) => {
      if (!word) return '';
      if (word.startsWith('[') && word.endsWith(']')) return word;
      const prefix = word.startsWith('[') ? '[' : '';
      const suffix = word.endsWith(']') ? ']' : '';
      const core = word.slice(prefix.length, word.length - suffix.length);
      if (!core) return word;
      const upper = core.toUpperCase();
      if (UPPERCASE_WORDS.has(upper)) return `${prefix}${upper}${suffix}`;
      if (core.includes('.')) {
        return (
          prefix +
          core
            .split('.')
            .map((part) => (part ? part.charAt(0).toUpperCase() + part.slice(1).toLowerCase() : ''))
            .join('.') +
          suffix
        );
      }
      if (core.includes('-')) {
        return (
          prefix +
          core
            .split('-')
            .map((part) => (part ? part.charAt(0).toUpperCase() + part.slice(1).toLowerCase() : ''))
            .join('-') +
          suffix
        );
      }
      return `${prefix}${core.charAt(0).toUpperCase()}${core.slice(1).toLowerCase()}${suffix}`;
    })
    .join(' ');
}

export function getRoleLabel(role?: string | null): string {
  switch (role) {
    case 'admin':
      return 'Administrator';
    case 'keamanan':
      return 'Biro Keamanan';
    case 'petugaspos':
      return 'Petugas Pos';
    default:
      return role ? formatTitleCase(role) : 'Petugas Pos';
  }
}

export function formatWilayahName(wilayah?: string | null): string {
  const clean = (wilayah || '').trim();
  if (!clean) return '-';
  return clean.replace(/^Wilayah\s+/i, '');
}
