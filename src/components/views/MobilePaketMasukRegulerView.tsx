'use client';
import React, { useState, useEffect } from 'react';
import {
  PackagePlus,
  Camera,
  Search,
  User,
  MapPin,
  CheckCircle2,
  Printer,
  X,
  AlertCircle,
  Building,
  Sparkles,
} from 'lucide-react';
import { packagesApi, studentsApi, wilayahApi } from '../../lib/api';
import { PackageItem, Student, WilayahItem } from '../../types';
import { useToast } from '../Toast';
import { CameraScannerModal } from '../modal/CameraScannerModal';

const DAFTAR_KURIR = [
  'J&T Express',
  'JNE Express',
  'SiCepat',
  'Shopee Xpress (SPX)',
  'Anteraja',
  'Pos Indonesia',
  'Ninja Xpress',
  'Lion Parcel',
  'Wahana',
  'ID Express',
  'Lainnya',
];

interface MobilePaketMasukRegulerViewProps {
  onSuccessCreated?: (pkg: PackageItem) => void;
  onOpenLabelPrint?: (pkg: PackageItem) => void;
}

export const MobilePaketMasukRegulerView: React.FC<MobilePaketMasukRegulerViewProps> = ({
  onSuccessCreated,
  onOpenLabelPrint,
}) => {
  const [trackingNumber, setTrackingNumber] = useState('');
  const [courier, setCourier] = useState('J&T Express');
  const [recipientName, setRecipientName] = useState('');
  const [recipientId, setRecipientId] = useState('');
  const [wilayah, setWilayah] = useState('');
  const [daerah, setDaerah] = useState('');
  const [room, setRoom] = useState('');
  const [rackLocation, setRackLocation] = useState('A-01');
  const [kondisi, setKondisi] = useState<'baik' | 'rusak'>('baik');
  const [notes, setNotes] = useState('');

  // Autocomplete student states
  const [students, setStudents] = useState<Student[]>([]);
  const [searchStudentTerm, setSearchStudentTerm] = useState('');
  const [isSearchingStudent, setIsSearchingStudent] = useState(false);
  const [filteredStudents, setFilteredStudents] = useState<Student[]>([]);

  // Wilayah master list from backend
  const [daftarWilayah, setDaftarWilayah] = useState<WilayahItem[]>([]);

  // Scanner modal state
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const { showToast } = useToast();

  useEffect(() => {
    // Load student database & authentic wilayah from backend
    studentsApi.getAll().then(setStudents).catch(console.error);
    wilayahApi.getAll().then(setDaftarWilayah).catch(console.error);
  }, []);

  // Filter students dynamically on input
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
    setIsSearchingStudent(false);
    showToast(`Data santri ${sName} dipilih`, 'info');
  };

  const selectedWilayahItem = daftarWilayah.find((w) => w.value === wilayah);
  const daerahList = selectedWilayahItem?.daerah || [];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!trackingNumber.trim()) {
      showToast('Nomor resi wajib diisi atau dipindai', 'error');
      return;
    }
    if (!recipientName.trim()) {
      showToast('Nama penerima wajib diisi', 'error');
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
        room,
        rackLocation,
        kondisi,
        notes: notes.trim() || undefined,
        type: 'regular',
        status: 'diterima_petugas',
      });

      showToast(`Paket resi ${created.trackingNumber} berhasil dicatat!`, 'success');

      // Reset form
      setTrackingNumber('');
      setRecipientName('');
      setRecipientId('');
      setWilayah('');
      setDaerah('');
      setRoom('');
      setNotes('');

      if (onSuccessCreated) onSuccessCreated(created);
      if (onOpenLabelPrint) onOpenLabelPrint(created);
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Gagal menyimpan data paket.';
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
            Penerimaan Paket Reguler
          </h2>
          <p className="text-[11px] text-slate-500">
            Form input paket ekspedisi masuk ke pos
          </p>
        </div>
        <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
          Reguler
        </span>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Nomor Resi + Tombol Scan Barcode */}
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-2">
          <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider">
            Nomor Resi Paket (Airway Bill) *
          </label>
          <div className="flex items-center gap-2">
            <input
              type="text"
              required
              placeholder="Ketik atau scan resi..."
              value={trackingNumber}
              onChange={(e) => setTrackingNumber(e.target.value.toUpperCase())}
              className="flex-1 px-3.5 py-3 text-sm font-mono font-bold bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl focus:outline-none focus:border-blue-600 text-slate-900 dark:text-white uppercase"
            />
            <button
              type="button"
              onClick={() => setIsScannerOpen(true)}
              className="px-4 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-md shadow-blue-600/30 active:scale-95 transition-transform shrink-0"
            >
              <Camera className="w-4 h-4" />
              <span>Scan</span>
            </button>
          </div>
        </div>

        {/* Kurir Ekspedisi */}
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-2">
          <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider">
            Kurir / Ekspedisi *
          </label>
          <select
            value={courier}
            onChange={(e) => setCourier(e.target.value)}
            className="w-full px-3.5 py-3 text-xs font-semibold bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl focus:outline-none focus:border-blue-600 text-slate-900 dark:text-white"
          >
            {DAFTAR_KURIR.map((k) => (
              <option key={k} value={k}>
                {k}
              </option>
            ))}
          </select>
        </div>

        {/* Data Penerima / Cari Santri Autocomplete */}
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider">
              Data Santri Penerima *
            </label>
            <span className="text-[10px] text-blue-600 dark:text-blue-400 font-medium">
              Cari otomatis via database
            </span>
          </div>

          {/* Quick Search Student Box */}
          <div className="relative">
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3.5" />
                <input
                  type="text"
                  placeholder="Ketik nama atau NIUP santri..."
                  value={searchStudentTerm}
                  onChange={(e) => setSearchStudentTerm(e.target.value)}
                  className="w-full pl-9 pr-3.5 py-2.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl focus:outline-none focus:border-blue-500 text-slate-900 dark:text-white"
                />
              </div>
            </div>

            {/* Suggestions dropdown */}
            {filteredStudents.length > 0 && (
              <div className="absolute left-0 right-0 top-full mt-1 z-20 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-xl overflow-hidden divide-y divide-slate-100 dark:divide-slate-700">
                {filteredStudents.map((s) => (
                  <button
                    key={s.niup}
                    type="button"
                    onClick={() => selectStudent(s)}
                    className="w-full text-left p-3 hover:bg-blue-50 dark:hover:bg-blue-950/40 text-xs flex items-center justify-between transition-colors"
                  >
                    <div>
                      <p className="font-bold text-slate-900 dark:text-white">
                        {s.nama_lengkap}
                      </p>
                      <p className="text-[10px] text-slate-400">
                        NIUP: {s.niup} • {s.wilayah}
                      </p>
                    </div>
                    <span className="text-[10px] font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/60 px-2 py-0.5 rounded">
                      Pilih
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Nama Lengkap Input */}
          <div>
            <label className="block text-[10px] font-medium text-slate-500 mb-1">
              Nama Lengkap Penerima
            </label>
            <input
              type="text"
              required
              placeholder="Contoh: Muhammad Nurul Huda"
              value={recipientName}
              onChange={(e) => setRecipientName(e.target.value)}
              className="w-full px-3.5 py-2.5 text-xs font-bold bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl focus:outline-none focus:border-blue-500 text-slate-900 dark:text-white"
            />
          </div>

          {/* NIUP Santri */}
          <div>
            <label className="block text-[10px] font-medium text-slate-500 mb-1">
              NIUP Santri (Opsional)
            </label>
            <input
              type="text"
              placeholder="Contoh: 02397227"
              value={recipientId}
              onChange={(e) => setRecipientId(e.target.value)}
              className="w-full px-3.5 py-2.5 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl focus:outline-none focus:border-blue-500 text-slate-900 dark:text-white"
            />
          </div>

          {/* Cascading Wilayah & Daerah */}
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
                className="w-full px-3.5 py-2.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl focus:outline-none focus:border-blue-500 text-slate-900 dark:text-white"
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
                Daerah / Blok / Kamar
              </label>
              <select
                value={daerah}
                disabled={!wilayah}
                onChange={(e) => setDaerah(e.target.value)}
                className="w-full px-3.5 py-2.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl focus:outline-none focus:border-blue-500 text-slate-900 dark:text-white disabled:opacity-50"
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

        {/* Penempatan Rak & Kondisi Fisik */}
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
          <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider">
            Penyimpanan & Kondisi Fisik
          </label>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[10px] font-medium text-slate-500 mb-1">
                Lokasi Rak
              </label>
              <input
                type="text"
                placeholder="Misal: A-01, B-03"
                value={rackLocation}
                onChange={(e) => setRackLocation(e.target.value.toUpperCase())}
                className="w-full px-3.5 py-2.5 text-xs font-mono font-bold bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white uppercase"
              />
            </div>

            <div>
              <label className="block text-[10px] font-medium text-slate-500 mb-1">
                Kondisi Paket
              </label>
              <select
                value={kondisi}
                onChange={(e) => setKondisi(e.target.value as any)}
                className="w-full px-3.5 py-2.5 text-xs font-semibold bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
              >
                <option value="baik">Kondisi Baik</option>
                <option value="rusak">Kemasan Rusak / Basah</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-medium text-slate-500 mb-1">
              Catatan Khusus (Opsional)
            </label>
            <input
              type="text"
              placeholder="Contoh: Barang pecah belah, makanan ringan..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-3.5 py-2.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
            />
          </div>
        </div>

        {/* Submit Action */}
        <button
          type="submit"
          disabled={submitting}
          className="w-full py-4 px-4 rounded-2xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-extrabold text-xs shadow-lg shadow-blue-600/30 flex items-center justify-center gap-2 active:scale-95 transition-transform"
        >
          {submitting ? (
            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
          ) : (
            <CheckCircle2 className="w-4 h-4" />
          )}
          <span>{submitting ? 'Menyimpan Paket...' : 'Simpan & Siapkan Label Cetak'}</span>
        </button>
      </form>

      {/* Camera Barcode Scanner Modal */}
      <CameraScannerModal
        isOpen={isScannerOpen}
        onClose={() => setIsScannerOpen(false)}
        onScanSuccess={(code) => {
          setTrackingNumber(code);
          showToast(`Resi ${code} berhasil dipindai!`, 'success');
        }}
      />
    </div>
  );
};
