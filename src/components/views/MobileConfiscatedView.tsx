'use client';

import React, { useState, useEffect } from 'react';
import {
  ShieldAlert,
  Search,
  Camera,
  Plus,
  Eye,
  CheckCircle2,
  RotateCcw,
  AlertTriangle,
  Upload,
  X,
  FileText,
  Clock,
  ArrowRight,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { packagesApi } from '../../lib/api';
import { PackageItem, Operator } from '../../types';
import { useToast } from '../Toast';
import { CameraScannerModal } from '../modal/CameraScannerModal';
import { BottomSheet } from '../ui/BottomSheet';
import { processAndCompressImage } from '../../lib/image-utils';

interface MobileConfiscatedViewProps {
  currentUser: Operator | null;
}

export const MobileConfiscatedView: React.FC<MobileConfiscatedViewProps> = ({ currentUser }) => {
  const [confiscatedList, setConfiscatedList] = useState<PackageItem[]>([]);
  const [selectedPackage, setSelectedPackage] = useState<PackageItem | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [reasonFilter, setReasonFilter] = useState('all');
  const [loading, setLoading] = useState(false);

  // Bottom sheets
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [isScannerOpen, setIsScannerOpen] = useState(false);

  // New Confiscation State
  const [trackingNumberInput, setTrackingNumberInput] = useState('');
  const [targetPackage, setTargetPackage] = useState<PackageItem | null>(null);
  const [isSearchingPackage, setIsSearchingPackage] = useState(false);
  const [confiscatedReason, setConfiscatedReason] = useState('Elektronik Terlarang');
  const [confiscatedNotes, setConfiscatedNotes] = useState('');
  const [evidencePhoto, setEvidencePhoto] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Action state (Release / RTS)
  const [releaseAction, setReleaseAction] = useState<'dilepaskan' | 'dikembalikan' | null>(null);
  const [releaseNotes, setReleaseNotes] = useState('');
  const [actionSubmitting, setActionSubmitting] = useState(false);

  const { showToast } = useToast();

  const fetchConfiscated = async () => {
    setLoading(true);
    try {
      const data = await packagesApi.getAll({
        search: searchQuery,
        status: 'disita',
      });
      setConfiscatedList(data);
    } catch (err: any) {
      showToast('Gagal memuat daftar sitaan: ' + (err.message || 'Error'), 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchConfiscated();
  }, [searchQuery]);

  const handleSearchPackage = async (code: string) => {
    if (!code.trim()) return;
    setIsSearchingPackage(true);
    try {
      const pkg = await packagesApi.getByTrackingNumber(code.trim());
      setTargetPackage(pkg);
      showToast(`Paket ${pkg.tracking_number} ditemukan`, 'success');
    } catch {
      showToast('Paket tidak ditemukan dalam sistem!', 'error');
      setTargetPackage(null);
    } finally {
      setIsSearchingPackage(false);
    }
  };

  const handlePhotoCapture = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      try {
        const compressed = await processAndCompressImage(file);
        setEvidencePhoto(compressed.base64);
        showToast('Foto bukti sitaan berhasil diproses', 'success');
      } catch {
        showToast('Gagal memproses gambar bukti', 'error');
      }
    }
  };

  const handleSaveConfiscation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetPackage) {
      showToast('Pilih paket yang akan disita terlebih dahulu!', 'error');
      return;
    }

    setSubmitting(true);
    try {
      await packagesApi.update(targetPackage.id, {
        status: 'disita',
        confiscated_reason: confiscatedReason,
        confiscated_notes: confiscatedNotes,
        evidence_photo: evidencePhoto || undefined,
      });

      showToast(`Paket ${targetPackage.tracking_number} berhasil disita!`, 'success');
      setIsAddOpen(false);
      resetForm();
      fetchConfiscated();
    } catch (err: any) {
      showToast('Gagal menyita paket: ' + (err.message || 'Terjadi kesalahan'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleExecuteRelease = async () => {
    if (!selectedPackage || !releaseAction) return;

    setActionSubmitting(true);
    try {
      const newStatus = releaseAction === 'dilepaskan' ? 'diterima' : 'dikembalikan';
      await packagesApi.update(selectedPackage.id, {
        status: newStatus,
        notes: releaseNotes
          ? `${selectedPackage.notes || ''} [${releaseAction.toUpperCase()}: ${releaseNotes}]`
          : selectedPackage.notes,
      });

      showToast(
        `Paket berhasil ${releaseAction === 'dilepaskan' ? 'diserahkan ke santri' : 'diproses RTS'}`,
        'success'
      );
      setReleaseAction(null);
      setReleaseNotes('');
      setIsDetailOpen(false);
      setSelectedPackage(null);
      fetchConfiscated();
    } catch (err: any) {
      showToast('Gagal memproses tindakan: ' + (err.message || 'Error'), 'error');
    } finally {
      setActionSubmitting(false);
    }
  };

  const resetForm = () => {
    setTargetPackage(null);
    setTrackingNumberInput('');
    setConfiscatedReason('Elektronik Terlarang');
    setConfiscatedNotes('');
    setEvidencePhoto(null);
  };

  const filteredList = confiscatedList.filter((item) => {
    if (reasonFilter === 'all') return true;
    return item.confiscated_reason === reasonFilter;
  });

  return (
    <div className="space-y-4 pb-20">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-amber-600 via-rose-600 to-red-600 rounded-2xl p-4 text-white shadow-lg">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-white/20 backdrop-blur-md flex items-center justify-center">
              <ShieldAlert className="w-6 h-6 text-white" />
            </div>
            <div>
              <h2 className="text-lg font-bold">Log Sitaan Keamanan</h2>
              <p className="text-xs text-rose-100">Biro Keamanan & Ketertiban Santri</p>
            </div>
          </div>
          <button
            onClick={() => {
              resetForm();
              setIsAddOpen(true);
            }}
            className="flex items-center space-x-1 px-3 py-2 bg-white text-rose-700 rounded-xl text-xs font-bold shadow-md active:scale-95 transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Sita</span>
          </button>
        </div>
      </div>

      {/* Search & Filter Chips */}
      <div className="space-y-2">
        <div className="relative">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Cari santri, no. resi, atau alasan..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2.5 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl text-xs focus:ring-2 focus:ring-rose-500 transition-all outline-none"
          />
        </div>

        {/* Filter Pills */}
        <div className="flex space-x-2 overflow-x-auto pb-1 scrollbar-none text-xs">
          {['all', 'Elektronik Terlarang', 'Senjata Tajam / Berbahaya', 'Makanan Terlarang', 'Lainnya'].map(
            (reason) => (
              <button
                key={reason}
                onClick={() => setReasonFilter(reason)}
                className={`px-3 py-1.5 rounded-full whitespace-nowrap font-medium transition-all ${
                  reasonFilter === reason
                    ? 'bg-rose-600 text-white shadow-sm'
                    : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300'
                }`}
              >
                {reason === 'all' ? 'Semua Kategori' : reason}
              </button>
            )
          )}
        </div>
      </div>

      {/* List Sitaan */}
      <div className="space-y-3">
        {loading ? (
          <div className="text-center py-12">
            <div className="w-8 h-8 border-3 border-rose-500 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
            <p className="text-xs text-gray-500">Memuat log sitaan...</p>
          </div>
        ) : filteredList.length === 0 ? (
          <div className="bg-white dark:bg-gray-800 rounded-2xl p-8 text-center border border-dashed border-gray-200 dark:border-gray-700">
            <ShieldAlert className="w-12 h-12 text-gray-300 dark:text-gray-600 mx-auto mb-2" />
            <p className="text-sm font-semibold text-gray-700 dark:text-gray-300">
              Tidak Ada Barang Sitaan
            </p>
            <p className="text-xs text-gray-400 mt-1">
              Saat ini tidak ada paket yang sedang disita atau sesuai filter.
            </p>
          </div>
        ) : (
          filteredList.map((pkg) => (
            <motion.div
              key={pkg.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white dark:bg-gray-800 rounded-2xl p-4 border border-rose-100 dark:border-rose-900/30 shadow-sm space-y-3"
            >
              <div className="flex items-start justify-between">
                <div>
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-100 dark:bg-rose-900/40 text-rose-700 dark:text-rose-400">
                    {pkg.confiscated_reason || 'Barang Sitaan'}
                  </span>
                  <h3 className="font-bold text-sm text-gray-800 dark:text-gray-100 mt-1">
                    {pkg.recipient_name}
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    {pkg.wilayah} • {pkg.room_or_dorm || '-'}
                  </p>
                </div>
                <div className="text-right">
                  <span className="text-[10px] font-mono text-gray-400">
                    {pkg.tracking_number}
                  </span>
                  <div className="text-[10px] text-gray-400 mt-0.5">
                    {new Date(pkg.created_at || Date.now()).toLocaleDateString('id-ID')}
                  </div>
                </div>
              </div>

              {pkg.confiscated_notes && (
                <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/20 text-xs text-rose-800 dark:text-rose-300 border border-rose-100 dark:border-rose-900/20">
                  <span className="font-semibold">Catatan: </span>
                  {pkg.confiscated_notes}
                </div>
              )}

              <div className="flex items-center justify-between pt-2 border-t border-gray-100 dark:border-gray-700">
                {pkg.evidence_photo ? (
                  <span className="inline-flex items-center text-[11px] text-emerald-600 dark:text-emerald-400">
                    <CheckCircle2 className="w-3.5 h-3.5 mr-1" />
                    Ada Foto Bukti
                  </span>
                ) : (
                  <span className="inline-flex items-center text-[11px] text-amber-500">
                    <AlertTriangle className="w-3.5 h-3.5 mr-1" />
                    Tanpa Foto Bukti
                  </span>
                )}

                <button
                  onClick={() => {
                    setSelectedPackage(pkg);
                    setIsDetailOpen(true);
                  }}
                  className="px-3 py-1.5 bg-rose-600 text-white rounded-xl text-xs font-semibold shadow-sm hover:bg-rose-700 active:scale-95 transition-all flex items-center space-x-1"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Tindak Lanjuti</span>
                </button>
              </div>
            </motion.div>
          ))
        )}
      </div>

      {/* BOTTOM SHEET: FORM SITA PAKET */}
      <BottomSheet
        isOpen={isAddOpen}
        onClose={() => setIsAddOpen(false)}
        title="Penyitaan Paket Baru"
      >
        <form onSubmit={handleSaveConfiscation} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
              No. Resi / Kode Paket
            </label>
            <div className="flex space-x-2">
              <input
                type="text"
                placeholder="Scan / ketik no. resi..."
                value={trackingNumberInput}
                onChange={(e) => setTrackingNumberInput(e.target.value)}
                className="flex-1 px-3 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-xl text-xs outline-none focus:ring-2 focus:ring-rose-500"
              />
              <button
                type="button"
                onClick={() => setIsScannerOpen(true)}
                className="p-2.5 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200 rounded-xl hover:bg-gray-200"
              >
                <Camera className="w-4 h-4" />
              </button>
              <button
                type="button"
                disabled={isSearchingPackage || !trackingNumberInput.trim()}
                onClick={() => handleSearchPackage(trackingNumberInput)}
                className="px-3 py-2 bg-emerald-700 text-white text-xs font-semibold rounded-xl disabled:opacity-50"
              >
                Cari
              </button>
            </div>
          </div>

          {targetPackage && (
            <div className="p-3 bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800 rounded-xl text-xs space-y-1">
              <div className="font-bold text-emerald-800 dark:text-emerald-300">
                {targetPackage.recipient_name} ({targetPackage.tracking_number})
              </div>
              <div className="text-gray-600 dark:text-gray-300">
                {targetPackage.wilayah} • Status: {targetPackage.status}
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
              Kategori Pelanggaran
            </label>
            <select
              value={confiscatedReason}
              onChange={(e) => setConfiscatedReason(e.target.value)}
              className="w-full px-3 py-2.5 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-xl text-xs outline-none focus:ring-2 focus:ring-rose-500"
            >
              <option value="Elektronik Terlarang">Elektronik Terlarang (HP/Gadget)</option>
              <option value="Senjata Tajam / Berbahaya">Senjata Tajam / Berbahaya</option>
              <option value="Makanan Terlarang">Makanan Terlarang / Kadaluarsa</option>
              <option value="Obat Terlarang / Narkoba">Obat Terlarang / Zat Berbahaya</option>
              <option value="Pakaian / Atribut Non-Pesantren">Pakaian / Atribut Non-Pesantren</option>
              <option value="Lainnya">Pelanggaran Tata Tertib Lainnya</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
              Keterangan / Berita Acara Singkat
            </label>
            <textarea
              rows={3}
              placeholder="Jelaskan alasan penyitaan dan kondisi barang..."
              value={confiscatedNotes}
              onChange={(e) => setConfiscatedNotes(e.target.value)}
              className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-xl text-xs outline-none focus:ring-2 focus:ring-rose-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
              Foto Bukti Barang Sitaan
            </label>
            {evidencePhoto ? (
              <div className="relative rounded-xl overflow-hidden border border-gray-200 dark:border-gray-700 max-h-48">
                <img
                  src={evidencePhoto}
                  alt="Bukti sita"
                  className="w-full h-auto object-contain bg-black"
                />
                <button
                  type="button"
                  onClick={() => setEvidencePhoto(null)}
                  className="absolute top-2 right-2 p-1 bg-rose-600 text-white rounded-full shadow"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <label className="flex flex-col items-center justify-center p-4 border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-xl cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800">
                <Camera className="w-6 h-6 text-gray-400 mb-1" />
                <span className="text-xs text-gray-500">Ambil foto bukti sitaan</span>
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={handlePhotoCapture}
                  className="hidden"
                />
              </label>
            )}
          </div>

          <button
            type="submit"
            disabled={submitting || !targetPackage}
            className="w-full py-3 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl text-sm shadow-md disabled:opacity-50 active:scale-98 transition-all flex items-center justify-center space-x-2"
          >
            <ShieldAlert className="w-4 h-4" />
            <span>{submitting ? 'Menyimpan...' : 'Konfirmasi Sita Paket'}</span>
          </button>
        </form>
      </BottomSheet>

      {/* BOTTOM SHEET: DETAIL & TINDAK LANJUT */}
      <BottomSheet
        isOpen={isDetailOpen}
        onClose={() => {
          setIsDetailOpen(false);
          setReleaseAction(null);
        }}
        title="Tindak Lanjut Sitaan"
      >
        {selectedPackage && (
          <div className="space-y-4">
            <div className="bg-gray-50 dark:bg-gray-800 rounded-xl p-3 space-y-1 text-xs">
              <div className="font-bold text-sm text-gray-800 dark:text-gray-100">
                {selectedPackage.recipient_name}
              </div>
              <p className="text-gray-500">Resi: {selectedPackage.tracking_number}</p>
              <p className="text-gray-500">
                Wilayah: {selectedPackage.wilayah} ({selectedPackage.room_or_dorm || '-'})
              </p>
              <div className="mt-2 text-rose-600 font-semibold">
                Alasan: {selectedPackage.confiscated_reason}
              </div>
              {selectedPackage.confiscated_notes && (
                <p className="text-gray-600 dark:text-gray-300 italic">
                  "{selectedPackage.confiscated_notes}"
                </p>
              )}
            </div>

            {selectedPackage.evidence_photo && (
              <div>
                <span className="text-xs font-semibold text-gray-700 dark:text-gray-300 block mb-1">
                  Foto Barang Bukti:
                </span>
                <div className="rounded-xl overflow-hidden border border-gray-200 dark:border-gray-700 max-h-56 bg-black flex items-center justify-center">
                  <img
                    src={selectedPackage.evidence_photo}
                    alt="Bukti sitaan"
                    className="max-h-56 object-contain"
                  />
                </div>
              </div>
            )}

            {!releaseAction ? (
              <div className="grid grid-cols-2 gap-2 pt-2">
                <button
                  onClick={() => setReleaseAction('dilepaskan')}
                  className="p-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex flex-col items-center justify-center space-y-1 shadow-sm active:scale-95 transition-all"
                >
                  <CheckCircle2 className="w-5 h-5" />
                  <span>Lepas ke Santri</span>
                </button>
                <button
                  onClick={() => setReleaseAction('dikembalikan')}
                  className="p-3 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold flex flex-col items-center justify-center space-y-1 shadow-sm active:scale-95 transition-all"
                >
                  <RotateCcw className="w-5 h-5" />
                  <span>Kembalikan (RTS)</span>
                </button>
              </div>
            ) : (
              <div className="space-y-3 p-3 border border-gray-200 dark:border-gray-700 rounded-xl bg-gray-50 dark:bg-gray-800">
                <h4 className="text-xs font-bold text-gray-800 dark:text-gray-200">
                  {releaseAction === 'dilepaskan'
                    ? 'Penyerahan Sitaan ke Santri'
                    : 'Pengembalian Paket ke Kurir (RTS)'}
                </h4>
                <textarea
                  rows={2}
                  placeholder={`Catatan penyelesaian / penerima...`}
                  value={releaseNotes}
                  onChange={(e) => setReleaseNotes(e.target.value)}
                  className="w-full p-2 bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-xl text-xs outline-none"
                />
                <div className="flex space-x-2">
                  <button
                    onClick={() => setReleaseAction(null)}
                    className="flex-1 py-2 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-xl text-xs font-semibold"
                  >
                    Batal
                  </button>
                  <button
                    disabled={actionSubmitting}
                    onClick={handleExecuteRelease}
                    className="flex-1 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold disabled:opacity-50"
                  >
                    {actionSubmitting ? 'Memproses...' : 'Eksekusi'}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </BottomSheet>

      {/* MODAL SCANNER KAMERA */}
      <CameraScannerModal
        isOpen={isScannerOpen}
        onClose={() => setIsScannerOpen(false)}
        onScanSuccess={(code) => {
          setTrackingNumberInput(code);
          handleSearchPackage(code);
          setIsScannerOpen(false);
        }}
      />
    </div>
  );
};
