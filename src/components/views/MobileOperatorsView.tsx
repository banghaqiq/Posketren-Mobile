'use client';

import React, { useState, useEffect } from 'react';
import {
  UserCheck,
  Plus,
  Shield,
  Key,
  Edit2,
  Trash2,
  Search,
  Eye,
  EyeOff,
  CheckCircle2,
  X,
  User,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { operatorsApi, wilayahApi } from '../../lib/api';
import { Operator, Role } from '../../types';
import { useToast } from '../Toast';
import { BottomSheet } from '../ui/BottomSheet';

interface MobileOperatorsViewProps {
  currentUser?: Operator | null;
}

export const MobileOperatorsView: React.FC<MobileOperatorsViewProps> = ({ currentUser }) => {
  const [operators, setOperators] = useState<Operator[]>([]);
  const [daftarWilayah, setDaftarWilayah] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);

  // BottomSheet modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingOp, setEditingOp] = useState<Operator | null>(null);

  // Form states
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [name, setName] = useState('');
  const [role, setRole] = useState<Role>('petugaspos');
  const [wilayah, setWilayah] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const { showToast } = useToast();

  const fetchWilayah = async () => {
    try {
      const names = await wilayahApi.getNames();
      setDaftarWilayah(names);
      if (names.length > 0 && !wilayah) {
        setWilayah(names[0]);
      }
    } catch {
      // Fallback
    }
  };

  const fetchOperators = async () => {
    setLoading(true);
    try {
      const data = await operatorsApi.getAll();
      setOperators(data);
    } catch (err: any) {
      showToast('Gagal memuat petugas: ' + (err.message || 'Error'), 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWilayah();
    fetchOperators();
  }, []);

  const handleOpenAdd = () => {
    setEditingOp(null);
    setUsername('');
    setPassword('');
    setName('');
    setRole('petugaspos');
    setWilayah(daftarWilayah[0] || '');
    setIsActive(true);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (op: Operator) => {
    setEditingOp(op);
    setUsername(op.username);
    setPassword('');
    setName(op.name);
    setRole(op.role);
    setWilayah(op.wilayah || (daftarWilayah[0] || ''));
    setIsActive(op.is_active ?? op.isActive ?? true);
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !name.trim()) {
      showToast('Username dan Nama Petugas wajib diisi', 'error');
      return;
    }
    if (!editingOp && !password.trim()) {
      showToast('Password wajib diisi untuk akun baru', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const payload: any = {
        username: username.trim(),
        name: name.trim(),
        role,
        wilayah: role === 'keamanan' ? wilayah : undefined,
        is_active: isActive,
      };

      if (password.trim()) {
        payload.password = password.trim();
      }

      if (editingOp) {
        await operatorsApi.update(editingOp.id, payload);
        showToast(`Data akun ${username} berhasil diperbarui`, 'success');
      } else {
        await operatorsApi.create(payload);
        showToast(`Akun ${username} berhasil dibuat`, 'success');
      }

      setIsModalOpen(false);
      fetchOperators();
    } catch (err: any) {
      showToast('Gagal menyimpan petugas: ' + (err.message || 'Error'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string, uname: string) => {
    if (confirm(`Hapus akun petugas "${uname}"?`)) {
      try {
        await operatorsApi.delete(id);
        showToast('Petugas berhasil dihapus', 'success');
        fetchOperators();
      } catch (err: any) {
        showToast('Gagal menghapus petugas: ' + (err.message || 'Error'), 'error');
      }
    }
  };

  const filteredOperators = operators.filter(
    (op) =>
      op.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      op.username.toLowerCase().includes(searchQuery.toLowerCase()) ||
      op.role.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-4 pb-20">
      {/* Banner */}
      <div className="bg-gradient-to-r from-emerald-800 to-indigo-900 rounded-2xl p-4 text-white shadow-lg flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-white/20 backdrop-blur-md flex items-center justify-center">
            <UserCheck className="w-6 h-6 text-white" />
          </div>
          <div>
            <h2 className="text-lg font-bold">Manajemen Petugas</h2>
            <p className="text-xs text-indigo-100">Hak Akses & Role Pengguna</p>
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

      {/* Search */}
      <div className="relative">
        <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
        <input
          type="text"
          placeholder="Cari nama, username, atau role..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full pl-9 pr-4 py-2.5 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl text-xs focus:ring-2 focus:ring-indigo-500 transition-all outline-none"
        />
      </div>

      {/* Operators List */}
      <div className="space-y-2.5">
        {loading ? (
          <div className="text-center py-12">
            <div className="w-8 h-8 border-3 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
            <p className="text-xs text-gray-500">Memuat akun petugas...</p>
          </div>
        ) : filteredOperators.length === 0 ? (
          <div className="bg-white dark:bg-gray-800 rounded-2xl p-8 text-center border border-dashed border-gray-200 dark:border-gray-700">
            <UserCheck className="w-12 h-12 text-gray-300 dark:text-gray-600 mx-auto mb-2" />
            <p className="text-sm font-semibold text-gray-700 dark:text-gray-300">
              Petugas Tidak Ditemukan
            </p>
          </div>
        ) : (
          filteredOperators.map((op) => (
            <motion.div
              key={op.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white dark:bg-gray-800 rounded-2xl p-3.5 border border-gray-100 dark:border-gray-700 shadow-sm flex items-center justify-between"
            >
              <div className="flex items-center space-x-3">
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-sm ${
                    op.role === 'admin'
                      ? 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400'
                      : op.role === 'keamanan'
                      ? 'bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-400'
                      : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400'
                  }`}
                >
                  {op.role === 'admin' ? (
                    <Shield className="w-5 h-5" />
                  ) : op.role === 'keamanan' ? (
                    <Shield className="w-5 h-5 text-rose-600" />
                  ) : (
                    <User className="w-5 h-5" />
                  )}
                </div>
                <div>
                  <div className="flex items-center space-x-2">
                    <h3 className="font-bold text-xs text-gray-800 dark:text-gray-100">
                      {op.name}
                    </h3>
                    <span
                      className={`text-[9px] px-1.5 py-0.5 rounded font-bold uppercase ${
                        op.role === 'admin'
                          ? 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300'
                          : op.role === 'keamanan'
                          ? 'bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-300'
                          : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300'
                      }`}
                    >
                      {op.role}
                    </span>
                  </div>
                  <div className="flex items-center space-x-2 text-[11px] text-gray-400 mt-0.5">
                    <span className="font-mono">@{op.username}</span>
                    {op.wilayah && (
                      <>
                        <span>•</span>
                        <span>{op.wilayah}</span>
                      </>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center space-x-1">
                <button
                  onClick={() => handleOpenEdit(op)}
                  className="p-2 text-gray-500 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 rounded-xl transition-all"
                >
                  <Edit2 className="w-4 h-4" />
                </button>
                {op.id !== currentUser?.id && (
                  <button
                    onClick={() => handleDelete(op.id, op.username)}
                    className="p-2 text-gray-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 rounded-xl transition-all"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </motion.div>
          ))
        )}
      </div>

      {/* BOTTOM SHEET: FORM OPERATOR */}
      <BottomSheet
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingOp ? `Edit Akun: ${editingOp.username}` : 'Tambah Petugas Baru'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
              Nama Lengkap Petugas *
            </label>
            <input
              type="text"
              required
              placeholder="Contoh: Ahmad Fauzi"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-xl text-xs outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
              Username Login *
            </label>
            <input
              type="text"
              required
              placeholder="Contoh: petugaspos1"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-xl text-xs font-mono outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
              {editingOp ? 'Ganti Password (Kosongkan jika tetap)' : 'Password Akun *'}
            </label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                required={!editingOp}
                placeholder="Minimal 6 karakter..."
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3 py-2 pr-10 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-xl text-xs outline-none focus:ring-2 focus:ring-emerald-500"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
              Role / Peran Pengguna
            </label>
            <div className="grid grid-cols-3 gap-1.5">
              {[
                { r: 'petugaspos', label: 'Petugas Pos' },
                { r: 'keamanan', label: 'Keamanan' },
                { r: 'admin', label: 'Admin Utama' },
              ].map((item) => (
                <button
                  key={item.r}
                  type="button"
                  onClick={() => setRole(item.r as Role)}
                  className={`py-2 px-1 text-center rounded-xl text-[11px] font-bold border transition-all ${
                    role === item.r
                      ? 'bg-emerald-50 border-emerald-500 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300'
                      : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {role === 'keamanan' && (
            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Wilayah Tugas Keamanan
              </label>
              <select
                value={wilayah}
                onChange={(e) => setWilayah(e.target.value)}
                className="w-full px-3 py-2.5 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-xl text-xs outline-none focus:ring-2 focus:ring-emerald-500"
              >
                {daftarWilayah.map((w) => (
                  <option key={w} value={w}>
                    {w}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700/50 rounded-xl">
            <span className="text-xs font-semibold text-gray-700 dark:text-gray-300">
              Status Akun Aktif
            </span>
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-xl text-sm shadow-md disabled:opacity-50 active:scale-98 transition-all flex items-center justify-center space-x-2"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>{submitting ? 'Menyimpan...' : 'Simpan Akun Petugas'}</span>
          </button>
        </form>
      </BottomSheet>
    </div>
  );
};
