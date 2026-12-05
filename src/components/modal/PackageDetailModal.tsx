'use client';
import React from 'react';
import {
  Package,
  Clock,
  MapPin,
  User,
  Crown,
  Printer,
  CheckCircle2,
  ShieldAlert,
  Calendar,
  Layers,
  FileText,
  AlertTriangle,
  UtensilsCrossed,
} from 'lucide-react';
import { BottomSheet } from '../ui/BottomSheet';
import { PackageItem, PackageStatus } from '../../types';

interface PackageDetailModalProps {
  pkg: PackageItem | null;
  isOpen: boolean;
  onClose: () => void;
  onValidate?: (pkg: PackageItem) => void;
  onPrint?: (pkg: PackageItem) => void;
  onConfiscate?: (pkg: PackageItem) => void;
}

export const PackageDetailModal: React.FC<PackageDetailModalProps> = ({
  pkg,
  isOpen,
  onClose,
  onValidate,
  onPrint,
  onConfiscate,
}) => {
  if (!pkg) return null;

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
          label: 'Di Pos Paket (Belum Diambil)',
          color: 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300 border-blue-200 dark:border-blue-800',
        };
      case 'diterima_pengurus':
        return {
          label: 'Di Posko Wilayah Asrama',
          color: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800',
        };
      case 'telah_diterima':
      case 'telah_diantarkan':
        return {
          label: 'Telah Diterima Santri',
          color: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
        };
      case 'disita':
        return {
          label: 'Disita Biro Keamanan',
          color: 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300 border-rose-200 dark:border-rose-800',
        };
      case 'kadaluarsa':
      case 'dikembalikan':
        return {
          label: 'Kadaluarsa / RTS (Kembali ke Kurir)',
          color: 'bg-orange-100 text-orange-800 dark:bg-orange-950 dark:text-orange-300 border-orange-200 dark:border-orange-800',
        };
      default:
        return {
          label: status,
          color: 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-300 border-slate-200 dark:border-slate-700',
        };
    }
  };

  const statusInfo = getStatusBadge(pkg.status);
  const pengasuh = isPengasuh();

  return (
    <BottomSheet
      isOpen={isOpen}
      onClose={onClose}
      title="Rincian Informasi Paket"
      subtitle={`No. Resi: ${pkg.trackingNumber}`}
    >
      <div className="space-y-4">
        {/* Status Alert Banner */}
        <div className={`p-3 rounded-2xl border flex items-center justify-between ${statusInfo.color}`}>
          <div className="flex items-center gap-2">
            <Package className="w-4 h-4 shrink-0" />
            <span className="text-xs font-bold">{statusInfo.label}</span>
          </div>
          {pkg.type === 'jastip' && (
            <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-md bg-amber-500 text-white flex items-center gap-1">
              <UtensilsCrossed className="w-3 h-3" />
              Jastip
            </span>
          )}
        </div>

        {/* Dalem Kasepuhan Protocol Alert */}
        {pengasuh && (
          <div className="p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-200 flex items-start gap-2.5">
            <Crown className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-black">Protokol Khusus Keluarga Pengasuh</p>
              <p className="text-[11px] mt-0.5 opacity-90 leading-relaxed">
                Paket ditujukan untuk Dzurriyah / Dalem Kasepuhan. Wajib mengunggah foto bukti serah terima saat penyerahan.
              </p>
            </div>
          </div>
        )}

        {/* Recipient Details Section */}
        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 space-y-2.5">
          <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
            Informasi Penerima
          </p>

          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-500 dark:text-slate-400">Nama Penerima:</span>
            <span className="font-extrabold text-slate-900 dark:text-white text-right">
              {pkg.recipientName}
            </span>
          </div>

          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-500 dark:text-slate-400">NIUP Santri:</span>
            <span className="font-mono font-bold text-slate-700 dark:text-slate-300">
              {pkg.recipientId || '-'}
            </span>
          </div>

          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-500 dark:text-slate-400">Wilayah Asrama:</span>
            <span className="font-bold text-blue-600 dark:text-blue-400 text-right">
              {pkg.wilayah || 'Umum'}
            </span>
          </div>

          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-500 dark:text-slate-400">Daerah / Kamar:</span>
            <span className="font-medium text-slate-700 dark:text-slate-300 text-right">
              {pkg.daerah || '-'} {pkg.room ? `• ${pkg.room}` : ''}
            </span>
          </div>
        </div>

        {/* Courier & Storage Location */}
        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 space-y-2.5">
          <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
            Ekspedisi & Penempatan Rak
          </p>

          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-500 dark:text-slate-400">Kurir Pengantar:</span>
            <span className="font-bold uppercase text-slate-900 dark:text-white">
              {pkg.courier || '-'}
            </span>
          </div>

          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-500 dark:text-slate-400">Lokasi Rak / Lemari:</span>
            <span className="font-mono font-black text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/80 px-2 py-0.5 rounded-lg border border-amber-200 dark:border-amber-800">
              {pkg.rackLocation || 'Belum Ditentukan'}
            </span>
          </div>

          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-500 dark:text-slate-400">Waktu Masuk Pos:</span>
            <span className="font-medium text-slate-700 dark:text-slate-300">
              {new Date(pkg.dateReceived || pkg.created_at || Date.now()).toLocaleString('id-ID')}
            </span>
          </div>

          {pkg.receiverName && (
            <div className="flex items-center justify-between text-xs pt-1 border-t border-slate-200 dark:border-slate-700">
              <span className="text-emerald-600 dark:text-emerald-400 font-bold">Diterima Oleh:</span>
              <span className="font-bold text-slate-900 dark:text-white">
                {pkg.receiverName} ({pkg.receiverTime || '-'})
              </span>
            </div>
          )}
        </div>

        {/* Evidence Photo if present */}
        {pkg.proof_image && (
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80">
            <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-2">
              Foto Bukti Penyerahan
            </p>
            <div className="relative rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 aspect-video bg-black flex items-center justify-center">
              <img
                src={`data:${pkg.proof_image_mimetype || 'image/webp'};base64,${pkg.proof_image}`}
                alt="Bukti serah terima"
                className="w-full h-full object-contain"
              />
            </div>
          </div>
        )}

        {/* Bottom Actions */}
        <div className="pt-2 flex flex-col gap-2">
          {pkg.status !== 'telah_diterima' && onValidate && (
            <button
              onClick={() => {
                onClose();
                onValidate(pkg);
              }}
              className="w-full py-3.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-blue-600/30 active:scale-95 transition-transform"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Serahkan / Validasi Pengambilan</span>
            </button>
          )}

          {onPrint && (
            <button
              onClick={() => {
                onClose();
                onPrint(pkg);
              }}
              className="w-full py-3 px-4 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs flex items-center justify-center gap-2 active:scale-95 transition-transform"
            >
              <Printer className="w-4 h-4" />
              <span>Cetak Label Termal Blueprint (A6)</span>
            </button>
          )}

          {pkg.status !== 'disita' && onConfiscate && (
            <button
              onClick={() => {
                onClose();
                onConfiscate(pkg);
              }}
              className="w-full py-2.5 px-4 rounded-xl text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-xs font-semibold flex items-center justify-center gap-1.5 active:scale-95 transition-transform"
            >
              <ShieldAlert className="w-3.5 h-3.5" />
              <span>Penyitaan oleh Keamanan</span>
            </button>
          )}
        </div>
      </div>
    </BottomSheet>
  );
};
