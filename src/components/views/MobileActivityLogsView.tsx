'use client';

import React, { useState, useEffect } from 'react';
import {
  History,
  Filter,
  Clock,
  User,
  Shield,
  ShieldAlert,
  CheckCircle2,
  Package,
  RotateCcw,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { logsApi } from '../../lib/api';
import { ActivityLogItem, Operator } from '../../types';
import { useToast } from '../Toast';

interface MobileActivityLogsViewProps {
  currentUser?: Operator | null;
}

export const MobileActivityLogsView: React.FC<MobileActivityLogsViewProps> = ({ currentUser }) => {
  const [logs, setLogs] = useState<ActivityLogItem[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [typeFilter, setTypeFilter] = useState('all');
  const [loading, setLoading] = useState(false);

  const { showToast } = useToast();

  const fetchLogs = async (currentPage = 1, currentType = 'all') => {
    setLoading(true);
    try {
      const res = await logsApi.getAll(
        currentPage,
        15,
        currentType !== 'all' ? currentType : undefined
      );
      setLogs(res.data);
      setTotalPages(res.meta.totalPages || 1);
      setPage(res.meta.page || 1);
    } catch (err: any) {
      showToast('Gagal memuat log aktivitas', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs(page, typeFilter);
  }, [page, typeFilter]);

  const getActionBadge = (action: string) => {
    switch (action.toLowerCase()) {
      case 'paket_masuk':
      case 'create_package':
        return {
          icon: <Package className="w-3.5 h-3.5 text-emerald-600" />,
          color: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-400',
          label: 'Paket Masuk',
        };
      case 'validasi':
      case 'validate_package':
        return {
          icon: <CheckCircle2 className="w-3.5 h-3.5 text-blue-600" />,
          color: 'bg-blue-100 text-blue-800 dark:bg-blue-950/40 dark:text-blue-400',
          label: 'Validasi',
        };
      case 'disita':
      case 'confiscate_package':
        return {
          icon: <ShieldAlert className="w-3.5 h-3.5 text-rose-600" />,
          color: 'bg-rose-100 text-rose-800 dark:bg-rose-950/40 dark:text-rose-400',
          label: 'Sita',
        };
      case 'dikembalikan':
      case 'rts_package':
        return {
          icon: <RotateCcw className="w-3.5 h-3.5 text-amber-600" />,
          color: 'bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-400',
          label: 'RTS',
        };
      case 'sinkronisasi':
        return {
          icon: <RefreshCw className="w-3.5 h-3.5 text-purple-600" />,
          color: 'bg-purple-100 text-purple-800 dark:bg-purple-950/40 dark:text-purple-400',
          label: 'Sinkronisasi',
        };
      default:
        return {
          icon: <History className="w-3.5 h-3.5 text-gray-600" />,
          color: 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300',
          label: action,
        };
    }
  };

  return (
    <div className="space-y-4 pb-20">
      {/* Banner */}
      <div className="bg-gradient-to-r from-slate-700 via-gray-800 to-zinc-900 rounded-2xl p-4 text-white shadow-lg">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-white/20 backdrop-blur-md flex items-center justify-center">
            <History className="w-6 h-6 text-white" />
          </div>
          <div>
            <h2 className="text-lg font-bold">Audit Log Sistem</h2>
            <p className="text-xs text-gray-300">Rekam Jejak Operasional & Keamanan</p>
          </div>
        </div>
      </div>

      {/* Filter Horizontal */}
      <div className="flex space-x-2 overflow-x-auto pb-1 scrollbar-none text-xs">
        {[
          { id: 'all', label: 'Semua' },
          { id: 'paket_masuk', label: 'Paket Masuk' },
          { id: 'validasi', label: 'Validasi' },
          { id: 'disita', label: 'Sitaan' },
          { id: 'dikembalikan', label: 'RTS' },
          { id: 'sinkronisasi', label: 'Sinkronisasi' },
        ].map((item) => (
          <button
            key={item.id}
            onClick={() => {
              setTypeFilter(item.id);
              setPage(1);
            }}
            className={`px-3 py-1.5 rounded-full whitespace-nowrap font-medium transition-all ${
              typeFilter === item.id
                ? 'bg-gray-900 text-white dark:bg-white dark:text-gray-900 shadow-sm'
                : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Log Vertical Timeline */}
      <div className="space-y-3">
        {loading ? (
          <div className="text-center py-12">
            <div className="w-8 h-8 border-3 border-gray-600 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
            <p className="text-xs text-gray-500">Memuat log aktivitas...</p>
          </div>
        ) : logs.length === 0 ? (
          <div className="bg-white dark:bg-gray-800 rounded-2xl p-8 text-center border border-dashed border-gray-200 dark:border-gray-700">
            <History className="w-12 h-12 text-gray-300 dark:text-gray-600 mx-auto mb-2" />
            <p className="text-sm font-semibold text-gray-700 dark:text-gray-300">
              Tidak Ada Log Aktivitas
            </p>
          </div>
        ) : (
          logs.map((log) => {
            const badge = getActionBadge(log.action || log.type || '');
            return (
              <motion.div
                key={log.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white dark:bg-gray-800 rounded-2xl p-3.5 border border-gray-100 dark:border-gray-700 shadow-sm space-y-2"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <span
                      className={`inline-flex items-center space-x-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${badge.color}`}
                    >
                      {badge.icon}
                      <span>{badge.label}</span>
                    </span>
                    <span className="text-xs font-semibold text-gray-700 dark:text-gray-200">
                      {log.operator_name || 'Sistem Otomatis'}
                    </span>
                  </div>
                  <span className="text-[10px] text-gray-400 flex items-center">
                    <Clock className="w-3 h-3 mr-1" />
                    {new Date(log.created_at).toLocaleTimeString('id-ID', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>

                <p className="text-xs text-gray-600 dark:text-gray-300 pl-1 border-l-2 border-emerald-500">
                  {log.details || log.description || log.action}
                </p>

                <div className="text-[10px] text-gray-400 text-right">
                  {new Date(log.created_at).toLocaleDateString('id-ID', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                  })}
                </div>
              </motion.div>
            );
          })
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between pt-2">
          <button
            disabled={page <= 1}
            onClick={() => setPage(page - 1)}
            className="px-3 py-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl text-xs font-semibold flex items-center space-x-1 disabled:opacity-40"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Sebelumnya</span>
          </button>
          <span className="text-xs font-medium text-gray-500">
            Halaman {page} dari {totalPages}
          </span>
          <button
            disabled={page >= totalPages}
            onClick={() => setPage(page + 1)}
            className="px-3 py-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl text-xs font-semibold flex items-center space-x-1 disabled:opacity-40"
          >
            <span>Berikutnya</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
};
