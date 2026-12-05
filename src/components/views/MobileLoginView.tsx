'use client';

import React, { useState, useEffect } from 'react';
import {
  Package,
  Lock,
  User,
  ArrowRight,
  Eye,
  EyeOff,
  Sun,
  Moon,
  AlertCircle,
  Server,
  CheckCircle2,
  X,
  RotateCcw,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  authApi,
  getBackendOrigin,
  setCustomBackendUrl,
  testBackendConnection,
} from '../../lib/api';
import { useToast } from '../Toast';
import { useTheme } from '../ThemeContext';
import { Operator } from '../../types';

interface MobileLoginViewProps {
  onLoginSuccess: (user: Operator) => void;
}

export const MobileLoginView: React.FC<MobileLoginViewProps> = ({
  onLoginSuccess,
}) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Server Backend Settings state
  const [showServerModal, setShowServerModal] = useState(false);
  const [backendUrlInput, setBackendUrlInput] = useState('');
  const [activeServerLabel, setActiveServerLabel] = useState('');
  const [testingConn, setTestingConn] = useState(false);
  const [testResult, setTestResult] = useState<{
    ok: boolean;
    message: string;
    latencyMs: number;
  } | null>(null);

  const { showToast } = useToast();
  const { theme, toggleTheme } = useTheme();

  useEffect(() => {
    const origin = getBackendOrigin();
    setBackendUrlInput(origin);
    setActiveServerLabel(origin || 'Proxy Lokal (/api)');
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password) return;

    setLoading(true);
    setErrorMessage(null);

    try {
      const response = await authApi.login(username.trim().toLowerCase(), password);
      showToast(`Selamat datang, ${response.user.name}!`, 'success');
      onLoginSuccess(response.user);
    } catch (err: any) {
      const msg =
        err.response?.data?.message ||
        (err.code === 'ERR_NETWORK'
          ? 'Gagal terhubung ke server Backend. Cek alamat server di ikon Server (pojok kanan atas).'
          : 'Gagal login. Periksa kembali username dan password Anda.');
      setErrorMessage(msg);
      showToast(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleTestConnection = async () => {
    setTestingConn(true);
    setTestResult(null);
    const res = await testBackendConnection(backendUrlInput);
    setTestResult(res);
    setTestingConn(false);
  };

  const handleSaveServer = () => {
    setCustomBackendUrl(backendUrlInput);
    const updated = getBackendOrigin();
    setBackendUrlInput(updated);
    setActiveServerLabel(updated || 'Proxy Lokal (/api)');
    setShowServerModal(false);
    setTestResult(null);
    showToast('Alamat server Backend berhasil disimpan', 'success');
  };

  const handleResetServer = () => {
    setCustomBackendUrl('');
    const fallback = getBackendOrigin();
    setBackendUrlInput(fallback);
    setActiveServerLabel(fallback || 'Proxy Lokal (/api)');
    setTestResult(null);
    showToast('Alamat server dikembalikan ke pengaturan default', 'info');
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col justify-between p-4 transition-colors duration-200">
      {/* Top Header: Brand, Server Settings & Theme Toggle */}
      <div className="flex items-center justify-between pt-2 px-1">
        <div className="flex items-center space-x-2">
          <div className="w-8 h-8 rounded-xl bg-emerald-600 dark:bg-emerald-700 flex items-center justify-center text-white font-black text-xs shadow-md">
            NJ
          </div>
          <div>
            <h2 className="text-xs font-bold leading-tight text-slate-800 dark:text-slate-200">
              POSKETREN NJ
            </h2>
            <p className="text-[10px] text-slate-500 dark:text-slate-400">
              Nurul Jadid
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={() => {
              setTestResult(null);
              setShowServerModal(true);
            }}
            type="button"
            className="p-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700/80 rounded-xl shadow-sm transition-all text-slate-700 dark:text-slate-200 active:scale-95"
            aria-label="Pengaturan Server Backend"
            title="Pengaturan Server Backend"
          >
            <Server className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          </button>

          <button
            onClick={toggleTheme}
            type="button"
            className="p-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700/80 rounded-xl shadow-sm transition-all text-slate-700 dark:text-slate-200 active:scale-95"
            aria-label="Ubah Tema"
          >
            {theme === 'dark' ? (
              <Sun className="w-4 h-4 text-amber-400" />
            ) : (
              <Moon className="w-4 h-4 text-slate-600" />
            )}
          </button>
        </div>
      </div>

      {/* Main Login Card */}
      <div className="w-full max-w-sm mx-auto my-auto space-y-5">
        {/* Logo & Title */}
        <div className="text-center space-y-2">
          <div className="w-16 h-16 rounded-2xl bg-emerald-600 dark:bg-emerald-700 shadow-xl shadow-emerald-700/20 mx-auto flex items-center justify-center text-white border-2 border-emerald-500/20">
            <Package className="w-9 h-9" />
          </div>
          <div>
            <h1 className="text-xl font-black tracking-tight text-slate-900 dark:text-white">
              POSKETREN NJ
            </h1>
            <p className="text-xs text-slate-500 dark:text-emerald-400 font-medium">
              Aplikasi Manajemen Paket Santri
            </p>
          </div>
        </div>

        {/* Error Alert */}
        <AnimatePresence>
          {errorMessage && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 text-rose-700 dark:text-rose-300 text-xs flex items-center space-x-2.5 shadow-sm"
            >
              <AlertCircle className="w-4 h-4 text-rose-500 flex-shrink-0" />
              <span>{errorMessage}</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Form Container */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 shadow-lg shadow-slate-200/50 dark:shadow-none space-y-4">
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Username Petugas
              </label>
              <div className="relative">
                <User className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  required
                  autoCapitalize="none"
                  autoComplete="username"
                  placeholder="Masukkan username..."
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full pl-9 pr-3.5 py-2.5 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white placeholder-slate-400 outline-none focus:ring-2 focus:ring-emerald-500 dark:focus:ring-emerald-400 transition-all font-mono"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Kata Sandi
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  placeholder="Masukkan kata sandi..."
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-9 pr-10 py-2.5 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white placeholder-slate-400 outline-none focus:ring-2 focus:ring-emerald-500 dark:focus:ring-emerald-400 transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors"
                  aria-label={showPassword ? 'Sembunyikan password' : 'Lihat password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || !username.trim() || !password}
              className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98] text-white font-bold rounded-xl text-xs shadow-md shadow-emerald-600/30 disabled:opacity-50 transition-all flex items-center justify-center space-x-2 mt-2"
            >
              {loading ? (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <>
                  <span>Masuk ke Sistem</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Active Server Indicator */}
          <button
            type="button"
            onClick={() => {
              setTestResult(null);
              setShowServerModal(true);
            }}
            className="w-full pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-center space-x-1.5 text-[10px] text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"
          >
            <Server className="w-3 h-3 shrink-0" />
            <span className="truncate max-w-[260px]">Server: {activeServerLabel}</span>
          </button>
        </div>
      </div>

      {/* Footer */}
      <footer className="text-center text-[11px] text-slate-400 dark:text-slate-500 pb-2">
        Pos Pengiriman Paket Santri © {new Date().getFullYear()} Ponpes Nurul Jadid
      </footer>

      {/* Modal Pengaturan Server Backend */}
      <AnimatePresence>
        {showServerModal && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 30 }}
              className="w-full max-w-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <Server className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    Pengaturan Server Backend
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowServerModal(false)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Alamat URL Server Backend
                </label>
                <input
                  type="url"
                  placeholder="https://posketren-backend-production.up.railway.app"
                  value={backendUrlInput}
                  onChange={(e) => setBackendUrlInput(e.target.value)}
                  className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-mono text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-emerald-500"
                />
                <p className="text-[10px] text-slate-400 leading-relaxed">
                  Masukkan domain Railway/VPS (dengan <code className="font-mono">https://</code>) atau IP lokal komputer (contoh: <code className="font-mono">http://192.168.1.15:8080</code>). Tanpa akhiran <code className="font-mono">/api</code>.
                </p>
              </div>

              {testResult && (
                <div
                  className={`p-3 rounded-xl text-xs flex items-start space-x-2 border ${
                    testResult.ok
                      ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
                      : 'bg-rose-50 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300'
                  }`}
                >
                  {testResult.ok ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  ) : (
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  )}
                  <div>
                    <p className="font-semibold">{testResult.message}</p>
                    <p className="text-[10px] opacity-80">Latensi: {testResult.latencyMs} ms</p>
                  </div>
                </div>
              )}

              <div className="flex items-center space-x-2 pt-1">
                <button
                  type="button"
                  onClick={handleTestConnection}
                  disabled={testingConn}
                  className="flex-1 py-2.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold rounded-xl text-xs transition-all disabled:opacity-50"
                >
                  {testingConn ? 'Menguji...' : 'Tes Koneksi'}
                </button>
                <button
                  type="button"
                  onClick={handleResetServer}
                  className="p-2.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-500 rounded-xl"
                  title="Reset ke default"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleSaveServer}
                  className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs shadow-md transition-all"
                >
                  Simpan
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
