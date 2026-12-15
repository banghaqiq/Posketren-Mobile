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
