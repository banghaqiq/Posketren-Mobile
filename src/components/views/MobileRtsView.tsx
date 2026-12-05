'use client';

import React, { useState, useEffect } from 'react';
import {
  RotateCcw,
  Search,
  Package,
  CheckCircle2,
  AlertTriangle,
  Upload,
  Camera,
  X,
  FileText,
  Clock,
  Printer,
  Truck,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { packagesApi } from '../../lib/api';
import { PackageItem, Operator } from '../../types';
import { useToast } from '../Toast';
import { BottomSheet } from '../ui/BottomSheet';
import { processAndCompressImage } from '../../lib/image-utils';

interface MobileRtsViewProps {
  currentUser: Operator | null;
}

export const MobileRtsView: React.FC<MobileRtsViewProps> = ({ currentUser }) => {
  const [packages, setPackages] = useState<PackageItem[]>([]);
  const [selectedPackage, setSelectedPackage] = useState<PackageItem | null>(null);
  const [returnCourier, setReturnCourier] = useState('J&T Express');
  const [returnTrackingNumber, setReturnTrackingNumber] = useState('');
  const [notes, setNotes] = useState('');
  const [proofPhoto, setProofPhoto] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isProcessOpen, setIsProcessOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const { showToast } = useToast();

  const fetchRtsPackages = async () => {
    setLoading(true);
    try {
      const all = await packagesApi.getAll({ search: searchQuery });
      const pendingRts = all.filter(
        (p) => p.status === 'kadaluarsa' || p.status === 'paket_anonim'
      );
      setPackages(pendingRts);
    } catch (err: any) {
      showToast('Gagal memuat daftar RTS: ' + (err.message || 'Error'), 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRtsPackages();
  }, [searchQuery]);

  const handleOpenProcess = (pkg: PackageItem) => {
    setSelectedPackage(pkg);
    setReturnCourier(pkg.courier || 'J&T Express');
    const autoRtsResi = `RTS-${pkg.tracking_number || pkg.trackingNumber}-${Math.floor(100 + Math.random() * 900)}`;
    setReturnTrackingNumber(autoRtsResi);
    setNotes('');
    setProofPhoto(null);
    setIsProcessOpen(true);
  };

  const handlePhotoCapture = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      try {
        const compressed = await processAndCompressImage(file);
        setProofPhoto(compressed.base64);
        showToast('Foto bukti serah terima RTS tersimpan', 'success');
      } catch {
        showToast('Gagal memproses gambar', 'error');
      }
    }
  };

  const handleProcessRts = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPackage) return;
    if (!returnTrackingNumber.trim()) {
      showToast('Nomor resi RTS pengembalian wajib diisi', 'error');
      return;
    }

    setSubmitting(true);
    try {
      await packagesApi.update(selectedPackage.id, {
        status: 'dikembalikan',
        returnCourier,
        returnTrackingNumber: returnTrackingNumber.trim(),
        notes: notes.trim() || 'Paket dikembalikan ke kurir ekspedisi asal (RTS)',
      });

      if (proofPhoto) {
        await packagesApi.uploadProof(selectedPackage.id, proofPhoto);
      }

      showToast(
        `Paket ${selectedPackage.tracking_number || selectedPackage.trackingNumber} berhasil diproses RTS`,
        'success'
      );
      setIsProcessOpen(false);
      setSelectedPackage(null);
      fetchRtsPackages();
    } catch (err: any) {
      showToast('Gagal memproses RTS: ' + (err.message || 'Error'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4 pb-20">
      {/* Banner */}
      <div className="bg-gradient-to-r from-amber-600 via-orange-600 to-amber-700 rounded-2xl p-4 text-white shadow-lg">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-white/20 backdrop-blur-md flex items-center justify-center">
            <RotateCcw className="w-6 h-6 text-white" />
          </div>
          <div>
            <h2 className="text-lg font-bold">Return to Sender (RTS)</h2>
            <p className="text-xs text-orange-100">
              Pengembalian Paket Kadaluarsa / Anonim ke Ekspedisi
            </p>
          </div>
        </div>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
        <input
          type="text"
          placeholder="Cari santri, no. resi, atau asrama..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full pl-9 pr-4 py-2.5 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl text-xs focus:ring-2 focus:ring-orange-500 transition-all outline-none"
        />
      </div>

      {/* Package List */}
      <div className="space-y-3">
        {loading ? (
          <div className="text-center py-12">
            <div className="w-8 h-8 border-3 border-orange-500 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
            <p className="text-xs text-gray-500">Memuat antrean RTS...</p>
          </div>
        ) : packages.length === 0 ? (
          <div className="bg-white dark:bg-gray-800 rounded-2xl p-8 text-center border border-dashed border-gray-200 dark:border-gray-700">
            <Package className="w-12 h-12 text-gray-300 dark:text-gray-600 mx-auto mb-2" />
            <p className="text-sm font-semibold text-gray-700 dark:text-gray-300">
              Tidak Ada Antrean RTS
            </p>
            <p className="text-xs text-gray-400 mt-1">
              Semua paket kadaluarsa dan paket anonim sudah diproses atau belum ada yang melebihi batas simpan.
            </p>
          </div>
        ) : (
          packages.map((pkg) => (
            <motion.div
              key={pkg.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white dark:bg-gray-800 rounded-2xl p-4 border border-orange-200 dark:border-orange-900/30 shadow-sm space-y-3"
            >
              <div className="flex items-start justify-between">
                <div>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      pkg.status === 'kadaluarsa'
                        ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
                        : 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400'
                    }`}
                  >
                    {pkg.status === 'kadaluarsa' ? 'KADALUARSA (>7 HARI)' : 'PAKET ANONIM'}
                  </span>
                  <h3 className="font-bold text-sm text-gray-800 dark:text-gray-100 mt-1">
                    {pkg.recipient_name || pkg.recipientName}
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    {pkg.wilayah} • Rak: {pkg.rack_location || pkg.rackLocation || '-'}
                  </p>
                </div>
                <div className="text-right">
                  <span className="text-[10px] font-mono text-gray-400">
                    {pkg.tracking_number || pkg.trackingNumber}
                  </span>
                  <div className="text-[10px] text-gray-400 mt-0.5 font-medium">
                    {pkg.courier}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-gray-100 dark:border-gray-700">
                <span className="text-[11px] text-gray-400 flex items-center">
                  <Clock className="w-3.5 h-3.5 mr-1" />
                  Masuk: {new Date(pkg.created_at || pkg.createdAt || '').toLocaleDateString('id-ID')}
                </span>

                <button
                  onClick={() => handleOpenProcess(pkg)}
                  className="px-3 py-1.5 bg-orange-600 hover:bg-orange-700 text-white rounded-xl text-xs font-semibold shadow-sm active:scale-95 transition-all flex items-center space-x-1"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Proses Pengembalian</span>
                </button>
              </div>
            </motion.div>
          ))
        )}
      </div>

      {/* BOTTOM SHEET PROSES RTS */}
      <BottomSheet
        isOpen={isProcessOpen}
        onClose={() => setIsProcessOpen(false)}
        title="Formulir Pengembalian RTS"
      >
        {selectedPackage && (
          <form onSubmit={handleProcessRts} className="space-y-4">
            <div className="p-3 bg-orange-50 dark:bg-orange-950/20 border border-orange-200 dark:border-orange-900/30 rounded-xl text-xs space-y-1">
              <div className="font-bold text-orange-900 dark:text-orange-300">
                {selectedPackage.recipient_name || selectedPackage.recipientName}
              </div>
              <p className="text-gray-600 dark:text-gray-300">
                No. Resi Awal: {selectedPackage.tracking_number || selectedPackage.trackingNumber}
              </p>
              <p className="text-gray-600 dark:text-gray-300">
                Kurir Asal: {selectedPackage.courier}
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Ekspedisi Pengembalian
              </label>
              <select
                value={returnCourier}
                onChange={(e) => setReturnCourier(e.target.value)}
                className="w-full px-3 py-2.5 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-xl text-xs outline-none focus:ring-2 focus:ring-orange-500"
              >
                {['J&T Express', 'JNE Express', 'SiCepat', 'Shopee Xpress', 'Ninja Xpress', 'POS Indonesia', 'Wahana', 'Lainnya'].map(
                  (c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  )
                )}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                No. Resi Pengembalian RTS
              </label>
              <input
                type="text"
                required
                value={returnTrackingNumber}
                onChange={(e) => setReturnTrackingNumber(e.target.value)}
                className="w-full px-3 py-2.5 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-xl text-xs font-mono outline-none focus:ring-2 focus:ring-orange-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Catatan Pengembalian
              </label>
              <textarea
                rows={2}
                placeholder="Misal: Paket tidak diambil > 7 hari / santri tidak ditemukan..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-xl text-xs outline-none focus:ring-2 focus:ring-orange-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Foto Bukti Serah Terima Kurir
              </label>
              {proofPhoto ? (
                <div className="relative rounded-xl overflow-hidden border border-gray-200 dark:border-gray-700 max-h-48">
                  <img
                    src={proofPhoto}
                    alt="Bukti RTS"
                    className="w-full h-auto object-contain bg-black"
                  />
                  <button
                    type="button"
                    onClick={() => setProofPhoto(null)}
                    className="absolute top-2 right-2 p-1 bg-red-600 text-white rounded-full shadow"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <label className="flex flex-col items-center justify-center p-4 border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-xl cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800">
                  <Camera className="w-6 h-6 text-gray-400 mb-1" />
                  <span className="text-xs text-gray-500">Ambil foto serah terima kurir</span>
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
              disabled={submitting}
              className="w-full py-3 bg-orange-600 hover:bg-orange-700 text-white font-bold rounded-xl text-sm shadow-md disabled:opacity-50 active:scale-98 transition-all flex items-center justify-center space-x-2"
            >
              <Truck className="w-4 h-4" />
              <span>{submitting ? 'Memproses...' : 'Konfirmasi Pengembalian (RTS)'}</span>
            </button>
          </form>
        )}
      </BottomSheet>
    </div>
  );
};
