'use client';
import React from 'react';
import {
  Package,
  Clock,
  MapPin,
  User,
  Crown,
  ChevronRight,
  Printer,
  CheckCircle2,
  AlertTriangle,
  UtensilsCrossed,
} from 'lucide-react';
import { PackageItem, PackageStatus } from '../../types';

interface PackageCardProps {
  pkg: PackageItem;
  onSelect?: (pkg: PackageItem) => void;
  onAction?: (pkg: PackageItem) => void;
  actionLabel?: string;
  actionIcon?: any;
  actionVariant?: 'primary' | 'success' | 'danger' | 'warning';
  onPrint?: (pkg: PackageItem) => void;
}

export const PackageCard: React.FC<PackageCardProps> = ({
  pkg,
  onSelect,
  onAction,
  actionLabel,
  actionIcon: ActionIcon,
  actionVariant = 'primary',
  onPrint,
}) => {
  // Check if intended for pesantren caregiver family
  const isPengasuh = () => {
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
  };

  const getStatusBadge = (status: PackageStatus) => {
    switch (status) {
      case 'diterima_petugas':
        return {
          label: 'Di Pos Paket',
          color: 'bg-blue-50 text-blue-700 dark:bg-blue-950/80 dark:text-blue-300 border-blue-200 dark:border-blue-800',
        };
      case 'diterima_pengurus':
        return {
          label: 'Di Asrama',
          color: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/80 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800',
        };
      case 'telah_diterima':
      case 'telah_diantarkan':
        return {
          label: 'Selesai / Diterima',
          color: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/80 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
        };
      case 'disita':
        return {
          label: 'Disita Keamanan',
          color: 'bg-rose-50 text-rose-700 dark:bg-rose-950/80 dark:text-rose-300 border-rose-200 dark:border-rose-800',
        };
      case 'kadaluarsa':
      case 'dikembalikan':
        return {
          label: 'RTS / Kadaluarsa',
          color: 'bg-orange-50 text-orange-700 dark:bg-orange-950/80 dark:text-orange-300 border-orange-200 dark:border-orange-800',
        };
      default:
        return {
          label: status,
          color: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-slate-200 dark:border-slate-700',
        };
    }
  };

  const statusInfo = getStatusBadge(pkg.status);
  const pengasuh = isPengasuh();

  const getActionButtonStyle = () => {
    switch (actionVariant) {
      case 'success':
        return 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-600/20';
      case 'danger':
        return 'bg-rose-600 hover:bg-rose-700 text-white shadow-rose-600/20';
      case 'warning':
        return 'bg-amber-600 hover:bg-amber-700 text-white shadow-amber-600/20';
      case 'primary':
      default:
        return 'bg-blue-600 hover:bg-blue-700 text-white shadow-blue-600/20';
    }
  };

  return (
    <div
      onClick={() => onSelect && onSelect(pkg)}
      className={`group relative bg-white dark:bg-slate-900 rounded-2xl border p-4 shadow-sm transition-all active:scale-[0.99] ${
        pengasuh
          ? 'border-amber-300 dark:border-amber-700/80 bg-gradient-to-br from-amber-50/20 to-transparent'
          : 'border-slate-200/90 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
      }`}
    >
      {/* Top Header: Courier, Type & Status */}
      <div className="flex items-center justify-between gap-2 mb-2.5">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="text-[11px] font-black uppercase px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 shrink-0">
            {pkg.courier || 'Ekspedisi'}
          </span>
          {pkg.type === 'jastip' && (
            <span className="flex items-center gap-1 text-[10px] font-extrabold px-1.5 py-0.5 rounded-md bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300 border border-amber-200 dark:border-amber-800 shrink-0">
              <UtensilsCrossed className="w-2.5 h-2.5" />
              Jastip
            </span>
          )}
          {pengasuh && (
            <span className="flex items-center gap-1 text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-amber-500 text-white shadow-sm shrink-0">
              <Crown className="w-2.5 h-2.5 fill-current" />
              Pengasuh
            </span>
          )}
        </div>

        <span
          className={`text-[10px] font-bold px-2 py-0.5 rounded-full border shrink-0 ${statusInfo.color}`}
        >
          {statusInfo.label}
        </span>
      </div>

      {/* Tracking Number & Rack */}
      <div className="flex items-center justify-between gap-2 mb-1.5">
        <p className="font-mono text-xs font-bold text-blue-600 dark:text-blue-400 truncate tracking-tight">
          {pkg.trackingNumber}
        </p>
        {pkg.rackLocation && (
          <span className="text-[10px] font-mono px-1.5 py-0.5 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded font-bold shrink-0">
            Rak: {pkg.rackLocation}
          </span>
        )}
      </div>

      {/* Recipient Name & NIUP */}
      <div className="flex items-baseline gap-2 mb-2">
        <h4 className="font-extrabold text-sm text-slate-900 dark:text-white truncate">
          {pkg.recipientName}
        </h4>
        {pkg.recipientId && (
          <span className="text-[10px] font-mono text-slate-400 dark:text-slate-500 shrink-0">
            ({pkg.recipientId})
          </span>
        )}
      </div>

      {/* Destination Wilayah & Daerah */}
      <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400 mb-3">
        <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
        <span className="truncate">
          {pkg.wilayah || 'Wilayah Umum'}
          {pkg.daerah ? ` • ${pkg.daerah}` : ''}
        </span>
      </div>

      {/* Footer: Date & Touch Action Buttons */}
      <div className="flex items-center justify-between pt-2.5 border-t border-slate-100 dark:border-slate-800 text-[10px] text-slate-400">
        <div className="flex items-center gap-1 truncate mr-2">
          <Clock className="w-3 h-3 shrink-0" />
          <span className="truncate">
            {new Date(pkg.dateReceived || pkg.created_at || Date.now()).toLocaleDateString('id-ID', {
              day: 'numeric',
              month: 'short',
              hour: '2-digit',
              minute: '2-digit',
            })}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0" onClick={(e) => e.stopPropagation()}>
          {onPrint && (
            <button
              onClick={() => onPrint(pkg)}
              className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-slate-900 active:scale-90 transition-transform"
              aria-label="Cetak Resi"
            >
              <Printer className="w-3.5 h-3.5" />
            </button>
          )}

          {onAction && actionLabel && (
            <button
              onClick={() => onAction(pkg)}
              className={`px-3 py-1.5 rounded-xl text-[11px] font-bold flex items-center gap-1 shadow-sm active:scale-95 transition-all ${getActionButtonStyle()}`}
            >
              {ActionIcon && <ActionIcon className="w-3.5 h-3.5" />}
              <span>{actionLabel}</span>
            </button>
          )}

          {onSelect && !onAction && (
            <div className="flex items-center text-slate-400 group-hover:text-blue-600 dark:group-hover:text-blue-400 font-medium">
              <span>Detail</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
