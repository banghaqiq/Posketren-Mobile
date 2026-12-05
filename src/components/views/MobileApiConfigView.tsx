'use client';

import React, { useState, useEffect } from 'react';
import {
  Server,
  RefreshCw,
  Save,
  CheckCircle2,
  AlertTriangle,
  Key,
  Calendar,
  Sparkles,
  Info,
  Clock,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { configApi } from '../../lib/api';
import { ApiConfigData } from '../../types';
import { useToast } from '../Toast';

export const MobileApiConfigView: React.FC = () => {
  const [config, setConfig] = useState<ApiConfigData | null>(null);
  const [baseUrl, setBaseUrl] = useState('');
  const [token, setToken] = useState('');
  const [syncFrequency, setSyncFrequency] = useState<'hourly' | 'daily' | 'weekly' | 'manual'>('daily');
  const [mappingJsonStr, setMappingJsonStr] = useState('');
  const [loading, setLoading] = useState(false);
  const [syncing, setSyncing] = useState(false);

  const { showToast } = useToast();

  const fetchConfig = async () => {
    try {
      const data = await configApi.get();
      setConfig(data);
      setBaseUrl(data.baseUrl || '');
      setToken(data.token || '');
      setSyncFrequency(data.syncFrequency || 'daily');
      setMappingJsonStr(JSON.stringify(data.mapping_json || {}, null, 2));
    } catch (err: any) {
      showToast('Gagal memuat konfigurasi API', 'error');
    }
  };

  useEffect(() => {
    fetchConfig();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      let parsedMapping = {};
      if (mappingJsonStr.trim()) {
        try {
          parsedMapping = JSON.parse(mappingJsonStr);
        } catch {
          showToast('Format JSON Mapping tidak valid!', 'error');
          setLoading(false);
          return;
        }
      }

      await configApi.update({
        baseUrl: baseUrl.trim(),
        token: token.trim(),
        syncFrequency,
        mapping_json: parsedMapping,
      });

      showToast('Konfigurasi API berhasil disimpan', 'success');
      fetchConfig();
    } catch (err: any) {
      showToast('Gagal menyimpan konfigurasi: ' + (err.message || 'Error'), 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleTriggerSync = async () => {
    setSyncing(true);
    try {
      const res = await configApi.triggerCron();
      showToast(`Sinkronisasi selesai! ${res.recordsUpdated} data santri diperbarui.`, 'success');
      fetchConfig();
    } catch (err: any) {
      showToast('Gagal memicu sinkronisasi: ' + (err.message || 'Error'), 'error');
    } finally {
      setSyncing(false);
    }
  };

  return (
    <div className="space-y-4 pb-20">
      {/* Banner */}
      <div className="bg-gradient-to-r from-blue-700 via-indigo-700 to-indigo-900 rounded-2xl p-4 text-white shadow-lg">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-white/20 backdrop-blur-md flex items-center justify-center">
            <Server className="w-6 h-6 text-white" />
          </div>
          <div>
            <h2 className="text-lg font-bold">Sinkronisasi API SIM</h2>
            <p className="text-xs text-blue-100">
              Integrasi Data Santri dengan Sistem Informasi Pesantren
            </p>
          </div>
        </div>
      </div>

      {/* Sync Status Card */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl p-4 border border-gray-100 dark:border-gray-700 shadow-sm space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <div
              className={`w-3 h-3 rounded-full ${
                config?.lastSyncStatus === 'success'
                  ? 'bg-emerald-500 animate-pulse'
                  : 'bg-amber-500'
              }`}
            />
            <span className="text-xs font-bold text-gray-700 dark:text-gray-200">
              Status Sinkronisasi Terakhir
            </span>
          </div>
          <span
            className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase ${
              config?.lastSyncStatus === 'success'
                ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300'
                : 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300'
            }`}
          >
            {config?.lastSyncStatus || 'Belum Ada'}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2 text-xs">
          <div className="p-2.5 bg-gray-50 dark:bg-gray-700/50 rounded-xl">
            <span className="text-[10px] text-gray-400 block">Waktu Terakhir</span>
            <span className="font-semibold text-gray-800 dark:text-gray-200">
              {config?.lastSyncAt
                ? new Date(config.lastSyncAt).toLocaleString('id-ID')
                : 'Belum pernah'}
            </span>
          </div>
          <div className="p-2.5 bg-gray-50 dark:bg-gray-700/50 rounded-xl">
            <span className="text-[10px] text-gray-400 block">Record Terupdate</span>
            <span className="font-semibold text-gray-800 dark:text-gray-200">
              {config?.recordsUpdated ?? 0} Santri
            </span>
          </div>
        </div>

        <button
          onClick={handleTriggerSync}
          disabled={syncing}
          className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 active:scale-98 text-white rounded-xl text-xs font-bold shadow-md transition-all flex items-center justify-center space-x-2 disabled:opacity-50"
        >
          <RefreshCw className={`w-4 h-4 ${syncing ? 'animate-spin' : ''}`} />
          <span>{syncing ? 'Menyinkronkan...' : 'Picu Sinkronisasi Sekarang'}</span>
        </button>
      </div>

      {/* Form Konfigurasi */}
      <form
        onSubmit={handleSave}
        className="bg-white dark:bg-gray-800 rounded-2xl p-4 border border-gray-100 dark:border-gray-700 shadow-sm space-y-3"
      >
        <h3 className="text-xs font-bold text-gray-800 dark:text-gray-200 uppercase tracking-wider">
          Parameter Endpoint API
        </h3>

        <div>
          <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
            Base URL SIM Pesantren
          </label>
          <input
            type="url"
            placeholder="https://sim.nuruljadid.net/api/v1"
            value={baseUrl}
            onChange={(e) => setBaseUrl(e.target.value)}
            className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-xl text-xs font-mono outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
            API Secret Bearer Token
          </label>
          <input
            type="password"
            placeholder="Bearer token otentikasi SIM..."
            value={token}
            onChange={(e) => setToken(e.target.value)}
            className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-xl text-xs font-mono outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
            Frekuensi Otomatisasi (Cron)
          </label>
          <select
            value={syncFrequency}
            onChange={(e) => setSyncFrequency(e.target.value as any)}
            className="w-full px-3 py-2.5 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-xl text-xs outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="hourly">Tiap 1 Jam Sekali</option>
            <option value="daily">Harian (Tiap Pukul 00:00 WIB)</option>
            <option value="weekly">Mingguan (Tiap Ahad Pukul 01:00 WIB)</option>
            <option value="manual">Manual Saja (Nonaktifkan Cron)</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
            Mapping Schema (JSON)
          </label>
          <textarea
            rows={4}
            value={mappingJsonStr}
            onChange={(e) => setMappingJsonStr(e.target.value)}
            className="w-full p-2.5 bg-gray-900 text-emerald-400 font-mono text-[11px] rounded-xl outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-xs shadow-md disabled:opacity-50 active:scale-98 transition-all flex items-center justify-center space-x-2"
        >
          <Save className="w-4 h-4" />
          <span>{loading ? 'Menyimpan...' : 'Simpan Konfigurasi'}</span>
        </button>
      </form>
    </div>
  );
};
