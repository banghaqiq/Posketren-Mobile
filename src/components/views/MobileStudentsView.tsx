'use client';

import React, { useState, useEffect } from 'react';
import {
  Users,
  Plus,
  Search,
  Edit2,
  Trash2,
  CheckCircle2,
  X,
  Filter,
  UserCheck,
  Building,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { studentsApi, wilayahApi } from '../../lib/api';
import { Student, WilayahItem } from '../../types';
import { useToast } from '../Toast';
import { BottomSheet } from '../ui/BottomSheet';

export const MobileStudentsView: React.FC = () => {
  const [students, setStudents] = useState<Student[]>([]);
  const [daftarWilayah, setDaftarWilayah] = useState<WilayahItem[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedWilayahFilter, setSelectedWilayahFilter] = useState('all');
  const [loading, setLoading] = useState(false);

  // Form modal / bottom sheet
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);

  // Form states
  const [niup, setNiup] = useState('');
  const [namaLengkap, setNamaLengkap] = useState('');
  const [jenisKelamin, setJenisKelamin] = useState('Laki-laki');
  const [wilayah, setWilayah] = useState('');
  const [daerah, setDaerah] = useState('');
  const [status, setStatus] = useState<'aktif' | 'alumni' | 'keluar'>('aktif');
  const [submitting, setSubmitting] = useState(false);

  const { showToast } = useToast();

  const wilayahTerpilih = daftarWilayah.find((item) => item.value === wilayah);
  const daftarDaerah = wilayahTerpilih?.daerah || [];

  const fetchWilayah = async () => {
    try {
      const data = await wilayahApi.getAll();
      setDaftarWilayah(data);
      if (data.length > 0 && !wilayah) {
        setWilayah(data[0].value);
      }
    } catch {
      // Fallback
    }
  };

  const fetchStudents = async () => {
    setLoading(true);
    try {
      const data = await studentsApi.getAll({
        search: searchQuery,
        wilayah: selectedWilayahFilter === 'all' ? undefined : selectedWilayahFilter,
      });
      setStudents(data);
    } catch (err: any) {
      showToast('Gagal memuat data santri: ' + (err.message || 'Error'), 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWilayah();
  }, []);

  useEffect(() => {
    fetchStudents();
  }, [searchQuery, selectedWilayahFilter]);

  const handleOpenAdd = () => {
    setEditingStudent(null);
    setNiup('');
    setNamaLengkap('');
    setJenisKelamin('Laki-laki');
    if (daftarWilayah.length > 0) {
      setWilayah(daftarWilayah[0].value);
      setDaerah(daftarWilayah[0].daerah[0] || '');
    }
    setStatus('aktif');
    setIsModalOpen(true);
  };

  const handleOpenEdit = (st: Student) => {
    setEditingStudent(st);
    setNiup(st.niup || '');
    setNamaLengkap(st.nama_lengkap || st.namaLengkap || st.name || '');
    setJenisKelamin(st.jenis_kelamin || st.jenisKelamin || 'Laki-laki');
    setWilayah(st.wilayah || '');
    setDaerah(st.daerah || st.room || '');
    setStatus((st.status as any) || 'aktif');
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!niup.trim() || !namaLengkap.trim()) {
      showToast('NIUP dan Nama Lengkap wajib diisi', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const payload: any = {
        niup: niup.trim(),
        nama_lengkap: namaLengkap.trim(),
        namaLengkap: namaLengkap.trim(),
        jenis_kelamin: jenisKelamin,
        jenisKelamin,
        wilayah,
        daerah,
        status,
      };

      if (editingStudent) {
        await studentsApi.update(editingStudent.niup, payload);
        showToast('Data santri berhasil diperbarui', 'success');
      } else {
        await studentsApi.create(payload);
        showToast('Santri baru berhasil ditambahkan', 'success');
      }

      setIsModalOpen(false);
      fetchStudents();
    } catch (err: any) {
      showToast('Gagal menyimpan santri: ' + (err.message || 'Error'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (confirm(`Yakin ingin menghapus data santri "${name}"?`)) {
      try {
        await studentsApi.delete(id);
        showToast('Santri berhasil dihapus', 'success');
        fetchStudents();
      } catch (err: any) {
        showToast('Gagal menghapus santri: ' + (err.message || 'Error'), 'error');
      }
    }
  };

  return (
    <div className="space-y-4 pb-20">
      {/* Banner */}
      <div className="bg-gradient-to-r from-emerald-800 to-teal-700 rounded-2xl p-4 text-white shadow-lg flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-white/20 backdrop-blur-md flex items-center justify-center">
            <Users className="w-6 h-6 text-white" />
          </div>
          <div>
            <h2 className="text-lg font-bold">Direktori Santri</h2>
            <p className="text-xs text-emerald-100">Database Santri Nurul Jadid</p>
          </div>
        </div>
        <button
          onClick={handleOpenAdd}
          className="flex items-center space-x-1 px-3 py-2 bg-white text-emerald-800 rounded-xl text-xs font-bold shadow-md active:scale-95 transition-all"
        >
          <Plus className="w-4 h-4" />
          <span>Tambah</span>
        </button>
      </div>

      {/* Search & Filter */}
      <div className="space-y-2">
        <div className="relative">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Cari nama santri, NIUP, atau kamar..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2.5 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl text-xs focus:ring-2 focus:ring-emerald-500 transition-all outline-none"
          />
        </div>

        {/* Wilayah Horizontal Scroll */}
        <div className="flex space-x-2 overflow-x-auto pb-1 scrollbar-none text-xs">
          <button
            onClick={() => setSelectedWilayahFilter('all')}
            className={`px-3 py-1.5 rounded-full whitespace-nowrap font-medium transition-all ${
              selectedWilayahFilter === 'all'
                ? 'bg-emerald-700 text-white shadow-sm'
                : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300'
            }`}
          >
            Semua Asrama ({students.length})
          </button>
          {daftarWilayah.map((w) => (
            <button
              key={w.value}
              onClick={() => setSelectedWilayahFilter(w.value)}
              className={`px-3 py-1.5 rounded-full whitespace-nowrap font-medium transition-all ${
                selectedWilayahFilter === w.value
                  ? 'bg-emerald-700 text-white shadow-sm'
                  : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300'
              }`}
            >
              {w.label}
            </button>
          ))}
        </div>
      </div>

      {/* List Santri */}
      <div className="space-y-2.5">
        {loading ? (
          <div className="text-center py-12">
            <div className="w-8 h-8 border-3 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
            <p className="text-xs text-gray-500">Memuat data santri...</p>
          </div>
        ) : students.length === 0 ? (
          <div className="bg-white dark:bg-gray-800 rounded-2xl p-8 text-center border border-dashed border-gray-200 dark:border-gray-700">
            <Users className="w-12 h-12 text-gray-300 dark:text-gray-600 mx-auto mb-2" />
            <p className="text-sm font-semibold text-gray-700 dark:text-gray-300">
              Santri Tidak Ditemukan
            </p>
            <p className="text-xs text-gray-400 mt-1">
              Gunakan kata kunci pencarian lain atau tambahkan data santri baru.
            </p>
          </div>
        ) : (
          students.map((st) => (
            <motion.div
              key={st.niup}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white dark:bg-gray-800 rounded-2xl p-3.5 border border-gray-100 dark:border-gray-700 shadow-sm flex items-center justify-between"
            >
              <div className="flex items-center space-x-3">
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-sm ${
                    (st.jenis_kelamin || st.jenisKelamin) === 'Perempuan'
                      ? 'bg-pink-100 text-pink-700 dark:bg-pink-900/30 dark:text-pink-400'
                      : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400'
                  }`}
                >
                  {(st.nama_lengkap || st.namaLengkap || st.name || '?')[0].toUpperCase()}
                </div>
                <div>
                  <h3 className="font-bold text-xs text-gray-800 dark:text-gray-100">
                    {st.nama_lengkap || st.namaLengkap || st.name}
                  </h3>
                  <div className="flex items-center space-x-2 text-[11px] text-gray-400 mt-0.5">
                    <span className="font-mono">{st.niup}</span>
                    <span>•</span>
                    <span className="truncate max-w-[150px]">
                      {st.wilayah} ({st.daerah || st.room || '-'})
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center space-x-1">
                <button
                  onClick={() => handleOpenEdit(st)}
                  className="p-2 text-gray-500 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 rounded-xl transition-all"
                >
                  <Edit2 className="w-4 h-4" />
                </button>
                <button
                  onClick={() =>
                    handleDelete(st.niup, st.nama_lengkap || st.namaLengkap || st.name || st.niup)
                  }
                  className="p-2 text-gray-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 rounded-xl transition-all"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </motion.div>
          ))
        )}
      </div>

      {/* BOTTOM SHEET: FORM SANTRI */}
      <BottomSheet
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingStudent ? 'Edit Data Santri' : 'Tambah Santri Baru'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
              Nomor Induk Santri (NIUP) *
            </label>
            <input
              type="text"
              required
              placeholder="Contoh: 202401001"
              value={niup}
              onChange={(e) => setNiup(e.target.value)}
              className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-xl text-xs font-mono outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
              Nama Lengkap Santri *
            </label>
            <input
              type="text"
              required
              placeholder="Nama lengkap santri..."
              value={namaLengkap}
              onChange={(e) => setNamaLengkap(e.target.value)}
              className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-xl text-xs outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
              Jenis Kelamin
            </label>
            <div className="grid grid-cols-2 gap-2">
              {['Laki-laki', 'Perempuan'].map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setJenisKelamin(g)}
                  className={`py-2 rounded-xl text-xs font-bold border transition-all ${
                    jenisKelamin === g
                      ? 'bg-emerald-50 border-emerald-500 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300'
                      : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400'
                  }`}
                >
                  {g}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
              Wilayah Asrama
            </label>
            <select
              value={wilayah}
              onChange={(e) => {
                const newW = e.target.value;
                setWilayah(newW);
                const found = daftarWilayah.find((w) => w.value === newW);
                if (found && found.daerah.length > 0) {
                  setDaerah(found.daerah[0]);
                } else {
                  setDaerah('');
                }
              }}
              className="w-full px-3 py-2.5 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-xl text-xs outline-none focus:ring-2 focus:ring-emerald-500"
            >
              {daftarWilayah.map((w) => (
                <option key={w.value} value={w.value}>
                  {w.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
              Daerah / Blok Kamar
            </label>
            {daftarDaerah.length > 0 ? (
              <select
                value={daerah}
                onChange={(e) => setDaerah(e.target.value)}
                className="w-full px-3 py-2.5 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-xl text-xs outline-none focus:ring-2 focus:ring-emerald-500"
              >
                {daftarDaerah.map((d: string) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            ) : (
              <input
                type="text"
                placeholder="Kamar / Blok..."
                value={daerah}
                onChange={(e) => setDaerah(e.target.value)}
                className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-xl text-xs outline-none focus:ring-2 focus:ring-emerald-500"
              />
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
              Status Santri
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as any)}
              className="w-full px-3 py-2.5 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-xl text-xs outline-none focus:ring-2 focus:ring-emerald-500"
            >
              <option value="aktif">Aktif</option>
              <option value="alumni">Alumni</option>
              <option value="keluar">Keluar</option>
            </select>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-xl text-sm shadow-md disabled:opacity-50 active:scale-98 transition-all flex items-center justify-center space-x-2"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>{submitting ? 'Menyimpan...' : 'Simpan Data Santri'}</span>
          </button>
        </form>
      </BottomSheet>
    </div>
  );
};
