'use client';
import React, { useState, useEffect, useRef } from 'react';
import {
  UtensilsCrossed,
  Camera,
  Search,
  User,
  MapPin,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Sparkles,
} from 'lucide-react';
import { packagesApi, studentsApi, wilayahApi } from '../../lib/api';
import { PackageItem, Student, WilayahItem } from '../../types';
import { useToast } from '../Toast';
import { CameraScannerModal } from '../modal/CameraScannerModal';
import { processAndCompressImage } from '../../lib/image-utils';

const DAFTAR_KURIR_JASTIP = [
  'Gojek / GoSend',
  'GrabExpress',
  'Maxim Delivery',
  'ShopeeFood',
  'Titipan Keluarga / Wali',
  'Travel / Bus / Ekspedisi Lokal',
  'Lainnya',
];

interface MobilePaketMasukJastipViewProps {
  onSuccessCreated?: (pkg: PackageItem) => void;
  onOpenLabelPrint?: (pkg: PackageItem) => void;
}

export const MobilePaketMasukJastipView: React.FC<MobilePaketMasukJastipViewProps> = ({
  onSuccessCreated,
  onOpenLabelPrint,
}) => {
  const [courier, setCourier] = useState('Gojek / GoSend');
  const [trackingNumber, setTrackingNumber] = useState('');
  const [recipientName, setRecipientName] = useState('');
  const [recipientId, setRecipientId] = useState('');
  const [wilayah, setWilayah] = useState('');
  const [daerah, setDaerah] = useState('');
  const [rackLocation, setRackLocation] = useState('JSTP-01');
  const [notes, setNotes] = useState('');
  const [proofImageBase64, setProofImageBase64] = useState<string | null>(null);

  // Autocomplete student states
  const [students, setStudents] = useState<Student[]>([]);
  const [searchStudentTerm, setSearchStudentTerm] = useState('');
  const [filteredStudents, setFilteredStudents] = useState<Student[]>([]);

  // Wilayah master list from backend
  const [daftarWilayah, setDaftarWilayah] = useState<WilayahItem[]>([]);

  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { showToast } = useToast();

  useEffect(() => {
    studentsApi.getAll().then(setStudents).catch(console.error);
    wilayahApi.getAll().then(setDaftarWilayah).catch(console.error);

    // Auto-generate Jastip reference resi if empty
    const now = new Date();
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const randomHex = Math.floor(1000 + Math.random() * 9000);
    setTrackingNumber(`JSTP-${mm}${randomHex}`);
  }, []);

  useEffect(() => {
    if (!searchStudentTerm.trim()) {
      setFilteredStudents([]);
      return;
    }
    const q = searchStudentTerm.toLowerCase();
    const matches = students
      .filter(
        (s) =>
          (s.nama_lengkap || s.namaLengkap || '').toLowerCase().includes(q) ||
          s.niup.toLowerCase().includes(q)
      )
      .slice(0, 5);
    setFilteredStudents(matches);
  }, [searchStudentTerm, students]);

  const selectStudent = (student: Student) => {
    const sName = student.nama_lengkap || student.namaLengkap || student.name || '';
    setRecipientName(sName);
    setRecipientId(student.niup);
    setWilayah(student.wilayah || '');
    setDaerah(student.daerah || '');
    setSearchStudentTerm('');
    showToast(`Data santri ${sName} dipilih`, 'info');
  };

  const selectedWilayahItem = daftarWilayah.find((w) => w.value === wilayah);
  const daerahList = selectedWilayahItem?.daerah || [];

  const handleCaptureImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const res = await processAndCompressImage(file, { maxWidth: 1000, quality: 0.7 });
      setProofImageBase64(res.base64);
      showToast('Foto makanan/titipan berhasil diproses (WebP)', 'success');
    } catch (err: any) {
      showToast(err.message || 'Gagal memproses gambar', 'error');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!recipientName.trim()) {
      showToast('Nama santri penerima wajib diisi', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const created = await packagesApi.create({
        trackingNumber: trackingNumber.trim(),
        courier,
        recipientName: recipientName.trim(),
        recipientId: recipientId.trim() || undefined,
        wilayah,
        daerah,
        rackLocation,
        kondisi: 'baik',
        notes: notes.trim() || 'Titipan Jastip Makanan/Minuman (Maks 24 Jam)',
        type: 'jastip',
        status: 'diterima_petugas',
        proof_image: proofImageBase64 || undefined,
        proof_image_mimetype: proofImageBase64 ? 'image/webp' : undefined,
      });

      showToast(`Paket Jastip untuk ${created.recipientName} berhasil dicatat!`, 'success');

      // Reset
      setRecipientName('');
      setRecipientId('');
      setWilayah('');
      setDaerah('');
      setNotes('');
      setProofImageBase64(null);

      // Regenerate new jastip resi
      const now = new Date();
      const mm = String(now.getMonth() + 1).padStart(2, '0');
      const randomHex = Math.floor(1000 + Math.random() * 9000);
      setTrackingNumber(`JSTP-${mm}${randomHex}`);

      if (onSuccessCreated) onSuccessCreated(created);
      if (onOpenLabelPrint) onOpenLabelPrint(created);
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Gagal mencatat titipan jastip.';
      showToast(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4 pb-20">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-black text-slate-900 dark:text-white">
            Layanan Jastip (24 Jam)
          </h2>
          <p className="text-[11px] text-slate-500">
            Titipan makanan, minuman & kurir instan
          </p>
        </div>
        <span className="text-[10px] font-black uppercase px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border border-amber-200 dark:border-amber-800 flex items-center gap-1">
          <UtensilsCrossed className="w-3 h-3" />
          Jastip
        </span>
      </div>

      {/* 24-Hour Policy Alert Card */}
      <div className="p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800/80 text-amber-900 dark:text-amber-200 flex items-start gap-2.5">
        <Clock className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
        <div>
          <p className="text-xs font-black">Batas Penyimpanan Maksimal 24 Jam</p>
          <p className="text-[11px] opacity-90 leading-relaxed mt-0.5">
            Paket jastip berupa makanan/minuman wajib segera diambil dalam 24 jam. Jika melewati batas, paket otomatis dialihkan ke protokol kadaluarsa.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Identitas Resi & Kurir Pengantar */}
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
          <div>
            <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider mb-1.5">
              Kode Referensi Resi Jastip *
            </label>
            <div className="flex items-center gap-2">
              <input
                type="text"
                required
                value={trackingNumber}
                onChange={(e) => setTrackingNumber(e.target.value.toUpperCase())}
                className="flex-1 px-3.5 py-2.5 text-xs font-mono font-bold bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl uppercase text-amber-600 dark:text-amber-400"
              />
              <button
                type="button"
                onClick={() => setIsScannerOpen(true)}
                className="px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold text-xs flex items-center gap-1 active:scale-95 transition-transform"
              >
                <Camera className="w-3.5 h-3.5" />
                <span>Scan</span>
              </button>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider mb-1.5">
              Layanan / Pengantar *
            </label>
            <select
              value={courier}
              onChange={(e) => setCourier(e.target.value)}
              className="w-full px-3.5 py-2.5 text-xs font-semibold bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
            >
              {DAFTAR_KURIR_JASTIP.map((k) => (
                <option key={k} value={k}>
                  {k}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Data Santri Penerima */}
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
          <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider">
            Santri Penerima Makanan *
          </label>

          {/* Search Autocomplete */}
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
            <input
              type="text"
              placeholder="Cari nama santri penerima..."
              value={searchStudentTerm}
              onChange={(e) => setSearchStudentTerm(e.target.value)}
              className="w-full pl-9 pr-3.5 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl focus:outline-none focus:border-amber-500 text-slate-900 dark:text-white"
            />

            {filteredStudents.length > 0 && (
              <div className="absolute left-0 right-0 top-full mt-1 z-20 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-xl overflow-hidden divide-y divide-slate-100 dark:divide-slate-700">
                {filteredStudents.map((s) => (
                  <button
                    key={s.niup}
                    type="button"
                    onClick={() => selectStudent(s)}
                    className="w-full text-left p-2.5 hover:bg-amber-50 dark:hover:bg-amber-950/40 text-xs flex items-center justify-between"
                  >
                    <div>
                      <p className="font-bold text-slate-900 dark:text-white">
                        {s.nama_lengkap}
                      </p>
                      <p className="text-[10px] text-slate-400">{s.wilayah}</p>
                    </div>
                    <span className="text-[10px] font-bold text-amber-600 bg-amber-50 px-2 py-0.5 rounded">
                      Pilih
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div>
            <label className="block text-[10px] font-medium text-slate-500 mb-1">
              Nama Lengkap Santri
            </label>
            <input
              type="text"
              required
              placeholder="Contoh: Siti Fatimah Az-Zahro"
              value={recipientName}
              onChange={(e) => setRecipientName(e.target.value)}
              className="w-full px-3.5 py-2.5 text-xs font-bold bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
            />
          </div>

          <div className="grid grid-cols-1 gap-2.5">
            <div>
              <label className="block text-[10px] font-medium text-slate-500 mb-1">
                Wilayah Asrama
              </label>
              <select
                value={wilayah}
                onChange={(e) => {
                  setWilayah(e.target.value);
                  setDaerah('');
                }}
                className="w-full px-3.5 py-2.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
              >
                <option value="">Pilih Wilayah Asrama</option>
                {daftarWilayah.map((w) => (
                  <option key={w.value} value={w.value}>
                    {w.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-medium text-slate-500 mb-1">
                Daerah / Kamar
              </label>
              <select
                value={daerah}
                disabled={!wilayah}
                onChange={(e) => setDaerah(e.target.value)}
                className="w-full px-3.5 py-2.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white disabled:opacity-50"
              >
                <option value="">
                  {wilayah ? 'Pilih Daerah Asrama' : 'Pilih Wilayah Terlebih Dahulu'}
                </option>
                {daerahList.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Foto Makanan & Rak Jastip */}
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
          <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider">
            Foto Bukti Titipan & Rak
          </label>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={handleCaptureImage}
          />

          {proofImageBase64 ? (
            <div className="relative rounded-xl overflow-hidden border border-amber-300 aspect-video bg-black flex items-center justify-center">
              <img
                src={`data:image/webp;base64,${proofImageBase64}`}
                alt="Foto Titipan Jastip"
                className="w-full h-full object-contain"
              />
              <button
                type="button"
                onClick={() => setProofImageBase64(null)}
                className="absolute top-2 right-2 px-2 py-1 bg-black/70 text-white rounded-lg text-[10px] font-bold"
              >
                Hapus
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="w-full py-4 border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-xl flex flex-col items-center justify-center text-slate-500 hover:text-amber-600 hover:border-amber-400 active:scale-98 transition-all"
            >
              <Camera className="w-6 h-6 mb-1 text-amber-500" />
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Ambil Foto Kemasan Makanan
              </span>
              <span className="text-[10px] text-slate-400">
                Kamera Smartphone (WebP)
              </span>
            </button>
          )}

          <div>
            <label className="block text-[10px] font-medium text-slate-500 mb-1">
              Rak Khusus Jastip
            </label>
            <input
              type="text"
              value={rackLocation}
              onChange={(e) => setRackLocation(e.target.value.toUpperCase())}
              className="w-full px-3.5 py-2.5 text-xs font-mono font-bold bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl uppercase text-amber-700 dark:text-amber-400"
            />
          </div>
        </div>

        {/* Submit */}
        <button
          type="submit"
          disabled={submitting}
          className="w-full py-4 px-4 rounded-2xl bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white font-extrabold text-xs shadow-lg shadow-amber-600/30 flex items-center justify-center gap-2 active:scale-95 transition-transform"
        >
          {submitting ? (
            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
          ) : (
            <CheckCircle2 className="w-4 h-4" />
          )}
          <span>{submitting ? 'Menyimpan...' : 'Catat Paket Jastip & Cetak Label'}</span>
        </button>
      </form>

      {/* Barcode scanner */}
      <CameraScannerModal
        isOpen={isScannerOpen}
        onClose={() => setIsScannerOpen(false)}
        onScanSuccess={(code) => {
          setTrackingNumber(code);
          showToast(`Resi ${code} terbaca!`, 'success');
        }}
      />
    </div>
  );
};
