'use client';
import React, { useState, useEffect, useRef } from 'react';
import {
  CheckCircle2,
  Camera,
  Search,
  Package,
  Crown,
  AlertTriangle,
  User,
  MapPin,
  Clock,
  Printer,
  Sparkles,
} from 'lucide-react';
import { packagesApi } from '../../lib/api';
import { Operator, PackageItem } from '../../types';
import { useToast } from '../Toast';
import { CameraScannerModal } from '../modal/CameraScannerModal';
import { PackageCard } from '../ui/PackageCard';
import { BottomSheet } from '../ui/BottomSheet';
import { processAndCompressImage } from '../../lib/image-utils';

interface MobileValidationViewProps {
  currentUser: Operator | null;
  onOpenLabelPrint?: (pkg: PackageItem) => void;
}

export const MobileValidationView: React.FC<MobileValidationViewProps> = ({
  currentUser,
  onOpenLabelPrint,
}) => {
  const [packages, setPackages] = useState<PackageItem[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);

  // Scanner & Validation Sheet state
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [activeHandoverPackage, setActiveHandoverPackage] = useState<PackageItem | null>(null);
  const [receiverName, setReceiverName] = useState('');
  const [proofPhotoBase64, setProofPhotoBase64] = useState<string | null>(null);
  const [validating, setValidating] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const { showToast } = useToast();

  const fetchPackages = async () => {
    setLoading(true);
    try {
      const data = await packagesApi.getAll({
        search: searchQuery.trim() || undefined,
        status: 'diterima_petugas',
        wilayah: currentUser?.role === 'keamanan' ? (currentUser.wilayah || undefined) : undefined,
      });
      setPackages(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPackages();
  }, [searchQuery]);

  const handleScanCode = (code: string) => {
    const match = packages.find(
      (p) =>
        p.trackingNumber.toLowerCase() === code.toLowerCase() ||
        p.id.toLowerCase() === code.toLowerCase()
    );

    if (match) {
      showToast(`Paket ${match.trackingNumber} ditemukan!`, 'success');
      startHandover(match);
    } else {
      showToast(`Paket dengan kode ${code} tidak ditemukan di rak aktif.`, 'error');
      setSearchQuery(code);
    }
  };

  const isPengasuh = (pkg: PackageItem | null) => {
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
  };

  const startHandover = (pkg: PackageItem) => {
    setActiveHandoverPackage(pkg);
    setReceiverName(pkg.recipientName);
    setProofPhotoBase64(null);
  };

  const handleCapturePhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const res = await processAndCompressImage(file, { maxWidth: 1000, quality: 0.75 });
      setProofPhotoBase64(res.base64);
      showToast('Foto bukti serah terima berhasil diunggah (WebP)', 'success');
    } catch (err: any) {
      showToast(err.message || 'Gagal mengambil foto', 'error');
    }
  };

  const submitHandover = async () => {
    if (!activeHandoverPackage) return;

    if (!receiverName.trim()) {
      showToast('Nama pengambil paket wajib diisi', 'error');
      return;
    }

    const pengasuh = isPengasuh(activeHandoverPackage);
    if (pengasuh && !proofPhotoBase64) {
      showToast('Wajib mengambil foto bukti serah terima untuk Keluarga Pengasuh!', 'error');
      return;
    }

    setValidating(true);
    try {
      const nowStr = new Date().toLocaleTimeString('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
      });

      // Update status to telah_diterima
      await packagesApi.update(
        activeHandoverPackage.id,
        {
          status: 'telah_diterima',
          receiverName: receiverName.trim(),
          receiverTime: nowStr,
        },
        currentUser?.name || 'Petugas Pos'
      );

      // If proof photo exists, save proof
      if (proofPhotoBase64) {
        await packagesApi.saveProof(activeHandoverPackage.id, proofPhotoBase64, 'image/webp');
      }

      showToast(`Paket ${activeHandoverPackage.trackingNumber} berhasil diserahkan!`, 'success');
      setActiveHandoverPackage(null);
      fetchPackages();
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Gagal memproses validasi serah terima.';
      showToast(msg, 'error');
    } finally {
      setValidating(false);
    }
  };

  return (
    <div className="space-y-4 pb-20">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-black text-slate-900 dark:text-white">
            Validasi & Penyerahan
          </h2>
          <p className="text-[11px] text-slate-500">
            Scan barcode untuk serahkan paket ke santri
          </p>
        </div>
        <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
          {packages.length} Menunggu
        </span>
      </div>

      {/* Main Barcode Scan Action Card */}
      <button
        onClick={() => setIsScannerOpen(true)}
        className="w-full p-4 rounded-3xl bg-gradient-to-tr from-emerald-600 to-teal-700 text-white shadow-lg shadow-emerald-600/20 flex items-center justify-between active:scale-[0.98] transition-transform"
      >
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-white/20 backdrop-blur-sm flex items-center justify-center shrink-0">
            <Camera className="w-6 h-6 text-white" />
          </div>
          <div className="text-left">
            <p className="font-black text-sm">Scan Barcode / QR Resi</p>
            <p className="text-[11px] text-emerald-100/90">
              Arahkan kamera ke paket santri
            </p>
          </div>
        </div>
        <span className="px-3 py-1.5 rounded-xl bg-white text-emerald-900 font-extrabold text-xs shadow-sm">
          Pindai
        </span>
      </button>

      {/* Search Input Box */}
      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3.5" />
        <input
          type="text"
          placeholder="Cari no. resi atau nama santri..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full pl-9 pr-3.5 py-3 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl focus:outline-none focus:border-blue-500 text-slate-900 dark:text-white shadow-sm"
        />
      </div>

      {/* Package List */}
      <div className="space-y-2.5">
        {loading ? (
          <div className="p-12 text-center text-xs font-semibold text-slate-400">
            Memuat paket aktif...
          </div>
        ) : packages.length === 0 ? (
          <div className="p-8 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center">
            <Package className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto mb-2" />
            <p className="text-xs font-bold text-slate-700 dark:text-slate-300">
              Tidak Ada Paket Ditemukan
            </p>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Semua paket telah diserahkan atau gunakan kata kunci lain.
            </p>
          </div>
        ) : (
          packages.map((pkg) => (
            <PackageCard
              key={pkg.id}
              pkg={pkg}
              actionLabel="Serahkan"
              actionIcon={CheckCircle2}
              actionVariant="success"
              onAction={startHandover}
              onSelect={startHandover}
              onPrint={onOpenLabelPrint}
            />
          ))
        )}
      </div>

      {/* Handover Bottom Sheet */}
      <BottomSheet
        isOpen={!!activeHandoverPackage}
        onClose={() => setActiveHandoverPackage(null)}
        title="Validasi Serah Terima Paket"
        subtitle={`Resi: ${activeHandoverPackage?.trackingNumber}`}
      >
        {activeHandoverPackage && (
          <div className="space-y-4">
            {/* Dalem Kasepuhan Protocol Warning */}
            {isPengasuh(activeHandoverPackage) && (
              <div className="p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-200 flex items-start gap-2.5">
                <Crown className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-black">Wajib Foto Bukti Serah Terima</p>
                  <p className="text-[11px] mt-0.5 opacity-90 leading-relaxed">
                    Sesuai instruksi pesantren, paket untuk Dzurriyah Pengasuh wajib disertai foto serah terima fisik.
                  </p>
                </div>
              </div>
            )}

            {/* Recipient summary */}
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs space-y-1">
              <p className="font-extrabold text-slate-900 dark:text-white">
                {activeHandoverPackage.recipientName}
              </p>
              <p className="text-[11px] text-slate-500">
                {activeHandoverPackage.wilayah} • {activeHandoverPackage.daerah}
              </p>
              <p className="text-[10px] font-mono text-blue-600 dark:text-blue-400">
                Rak: {activeHandoverPackage.rackLocation} • Kurir: {activeHandoverPackage.courier}
              </p>
            </div>

            {/* Nama Pengambil */}
            <div>
              <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                Nama Pengambil / Penerima Nyata *
              </label>
              <input
                type="text"
                required
                placeholder="Nama santri / pengurus yang mengambil..."
                value={receiverName}
                onChange={(e) => setReceiverName(e.target.value)}
                className="w-full px-3.5 py-3 text-xs font-bold bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
              />
            </div>

            {/* Photo Capture Section */}
            <div>
              <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                Foto Bukti Penerima {isPengasuh(activeHandoverPackage) ? '(WAJIB)' : '(OPSIONAL)'}
              </label>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                className="hidden"
                onChange={handleCapturePhoto}
              />

              {proofPhotoBase64 ? (
                <div className="relative rounded-xl overflow-hidden border border-emerald-400 aspect-video bg-black flex items-center justify-center">
                  <img
                    src={`data:image/webp;base64,${proofPhotoBase64}`}
                    alt="Foto Serah Terima"
                    className="w-full h-full object-contain"
                  />
                  <button
                    type="button"
                    onClick={() => setProofPhotoBase64(null)}
                    className="absolute top-2 right-2 px-2.5 py-1 bg-black/75 text-white rounded-lg text-[10px] font-bold"
                  >
                    Ganti Foto
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className={`w-full py-4 border-2 border-dashed rounded-xl flex flex-col items-center justify-center active:scale-98 transition-all ${
                    isPengasuh(activeHandoverPackage)
                      ? 'border-amber-400 bg-amber-50/50 dark:bg-amber-950/20 text-amber-700 dark:text-amber-300'
                      : 'border-slate-300 dark:border-slate-700 text-slate-500'
                  }`}
                >
                  <Camera className="w-6 h-6 mb-1 text-blue-600" />
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                    Buka Kamera Smartphone
                  </span>
                  <span className="text-[10px] text-slate-400">
                    Ambil foto santri memegang paket (WebP Otomatis)
                  </span>
                </button>
              )}
            </div>

            {/* Submit Validation */}
            <button
              onClick={submitHandover}
              disabled={validating}
              className="w-full py-4 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-extrabold text-xs shadow-lg shadow-emerald-600/30 flex items-center justify-center gap-2 active:scale-95 transition-transform"
            >
              {validating ? (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <CheckCircle2 className="w-4 h-4" />
              )}
              <span>{validating ? 'Menyimpan...' : 'Konfirmasi Paket Telah Diterima'}</span>
            </button>
          </div>
        )}
      </BottomSheet>

      {/* Barcode Scanner Modal */}
      <CameraScannerModal
        isOpen={isScannerOpen}
        onClose={() => setIsScannerOpen(false)}
        onScanSuccess={handleScanCode}
        title="Validasi Resi Paket"
      />
    </div>
  );
};
