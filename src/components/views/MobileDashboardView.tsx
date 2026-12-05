'use client';
import React, { useState, useEffect } from 'react';
import {
  Package,
  PackagePlus,
  UtensilsCrossed,
  CheckCircle2,
  ShieldAlert,
  RotateCcw,
  Users,
  Search,
  RefreshCw,
  Clock,
  ArrowRight,
  TrendingUp,
  AlertTriangle,
} from 'lucide-react';
import { analyticsApi, packagesApi } from '../../lib/api';
import { DashboardStats, Operator, PackageItem } from '../../types';
import { PackageCard } from '../ui/PackageCard';
import { PackageDetailModal } from '../modal/PackageDetailModal';

interface MobileDashboardViewProps {
  currentUser: Operator | null;
  onNavigateTab: (tabId: string) => void;
  onOpenLabelPrint?: (pkg: PackageItem) => void;
}

export const MobileDashboardView: React.FC<MobileDashboardViewProps> = ({
  currentUser,
  onNavigateTab,
  onOpenLabelPrint,
}) => {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [recentPackages, setRecentPackages] = useState<PackageItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedPackage, setSelectedPackage] = useState<PackageItem | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      // Reuse recentPackages from analytics endpoint to avoid redundant 200-row network fetch on initial load
      const statsData = await analyticsApi.getStats();
      setStats(statsData);
      const pending = (statsData.recentPackages || []).filter(
        (p) => p.status === 'diterima_petugas'
      );
      setRecentPackages(
        pending.length > 0 ? pending.slice(0, 5) : (statsData.recentPackages || []).slice(0, 5)
      );
    } catch (err) {
      console.error('Failed to load dashboard stats:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const kpi = stats?.kpi;

  return (
    <div className="space-y-4 pb-20">
      {/* Welcome Banner Card */}
      <div className="p-4 rounded-3xl bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-900 text-white shadow-lg shadow-blue-600/20">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-black tracking-wider uppercase px-2 py-0.5 rounded-full bg-white/20 text-white backdrop-blur-sm">
              POSKETREN NJ
            </span>
            <span className="text-[10px] font-medium text-blue-200">
              Paiton, Probolinggo
            </span>
          </div>
          <button
            onClick={loadData}
            disabled={loading}
            className="p-1.5 rounded-full bg-white/10 hover:bg-white/20 active:scale-90 transition-transform"
            aria-label="Segarkan Data"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>

        <h2 className="text-base font-black leading-snug">
          Ahlan wa Sahlan, {currentUser?.name || 'Petugas'}!
        </h2>
        <p className="text-[11px] text-blue-100/90 mt-0.5 leading-relaxed">
          {currentUser?.role === 'keamanan'
            ? `Posko Keamanan: ${currentUser?.wilayah || 'Semua Wilayah'}`
            : 'Kelola paket masuk, jastip, dan validasi serah terima santri.'}
        </p>

        {/* Quick Action Grid inside banner */}
        <div className="grid grid-cols-2 gap-2 mt-4 pt-3 border-t border-white/15">
          <button
            onClick={() => onNavigateTab('validation')}
            className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-2xl bg-white text-blue-900 font-extrabold text-xs shadow-md active:scale-95 transition-transform"
          >
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>Scan Validasi</span>
          </button>

          {currentUser?.role !== 'keamanan' ? (
            <button
              onClick={() => onNavigateTab('input_reguler')}
              className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-2xl bg-blue-500/50 hover:bg-blue-500/70 border border-white/20 text-white font-bold text-xs active:scale-95 transition-transform"
            >
              <PackagePlus className="w-4 h-4 text-blue-200" />
              <span>Input Paket</span>
            </button>
          ) : (
            <button
              onClick={() => onNavigateTab('confiscated')}
              className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-2xl bg-rose-500/40 hover:bg-rose-500/60 border border-rose-300/30 text-white font-bold text-xs active:scale-95 transition-transform"
            >
              <ShieldAlert className="w-4 h-4 text-rose-200" />
              <span>Log Sitaan</span>
            </button>
          )}
        </div>
      </div>

      {/* KPI Stats Cards - Compact 2x2 Grid */}
      <div className="grid grid-cols-2 gap-2.5">
        {/* Paket Aktif di Pos */}
        <div
          onClick={() => onNavigateTab('validation')}
          className="p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm active:scale-95 transition-transform cursor-pointer"
        >
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-tight">
              Di Pos Paket
            </span>
            <div className="w-7 h-7 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              <Package className="w-3.5 h-3.5" />
            </div>
          </div>
          <p className="text-xl font-black text-slate-900 dark:text-white">
            {kpi?.inPos ?? (loading ? '...' : 0)}
          </p>
          <span className="text-[10px] font-medium text-blue-600 dark:text-blue-400 flex items-center gap-0.5 mt-1">
            <span>Siap diserahkan</span>
            <ArrowRight className="w-2.5 h-2.5" />
          </span>
        </div>

        {/* Layanan Jastip */}
        <div
          onClick={() => onNavigateTab('input_jastip')}
          className="p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm active:scale-95 transition-transform cursor-pointer"
        >
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[10px] font-bold text-amber-600 dark:text-amber-400 uppercase tracking-tight">
              Jastip 24 Jam
            </span>
            <div className="w-7 h-7 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <UtensilsCrossed className="w-3.5 h-3.5" />
            </div>
          </div>
          <p className="text-xl font-black text-amber-600 dark:text-amber-400">
            {kpi?.jastip ?? (loading ? '...' : 0)}
          </p>
          <span className="text-[10px] font-medium text-slate-400 flex items-center gap-0.5 mt-1">
            <span>Total aktif</span>
            <ArrowRight className="w-2.5 h-2.5" />
          </span>
        </div>

        {/* Paket Berhasil Diterima */}
        <div className="p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-tight">
              Telah Diterima
            </span>
            <div className="w-7 h-7 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <CheckCircle2 className="w-3.5 h-3.5" />
            </div>
          </div>
          <p className="text-xl font-black text-emerald-600 dark:text-emerald-400">
            {kpi?.delivered ?? (loading ? '...' : 0)}
          </p>
          <span className="text-[10px] text-slate-400 mt-1 block">
            Sukses terdistribusi
          </span>
        </div>

        {/* Barang Sitaan / Expired */}
        <div
          onClick={() => onNavigateTab(currentUser?.role === 'keamanan' ? 'confiscated' : 'rts')}
          className="p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm active:scale-95 transition-transform cursor-pointer"
        >
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-tight">
              Sita / RTS
            </span>
            <div className="w-7 h-7 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center">
              <ShieldAlert className="w-3.5 h-3.5" />
            </div>
          </div>
          <p className="text-xl font-black text-rose-600 dark:text-rose-400">
            {(kpi?.confiscated || 0) + (kpi?.expired || 0)}
          </p>
          <span className="text-[10px] font-medium text-rose-600 dark:text-rose-400 flex items-center gap-0.5 mt-1">
            <span>Perhatian khusus</span>
            <ArrowRight className="w-2.5 h-2.5" />
          </span>
        </div>
      </div>

      {/* Quick Filter Modules Bar */}
      <div className="p-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-around text-center">
        <button
          onClick={() => onNavigateTab('manifest')}
          className="flex flex-col items-center gap-1 min-w-[64px] active:scale-90 transition-transform"
        >
          <div className="w-10 h-10 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
            <Package className="w-5 h-5" />
          </div>
          <span className="text-[10px] font-bold text-slate-700 dark:text-slate-300">
            Manifest
          </span>
        </button>

        {currentUser?.role === 'admin' && (
          <button
            onClick={() => onNavigateTab('students')}
            className="flex flex-col items-center gap-1 min-w-[64px] active:scale-90 transition-transform"
          >
            <div className="w-10 h-10 rounded-2xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              <Users className="w-5 h-5" />
            </div>
            <span className="text-[10px] font-bold text-slate-700 dark:text-slate-300">
              Data Santri
            </span>
          </button>
        )}

        <button
          onClick={() => onNavigateTab('validation')}
          className="flex flex-col items-center gap-1 min-w-[64px] active:scale-90 transition-transform"
        >
          <div className="w-10 h-10 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <span className="text-[10px] font-bold text-slate-700 dark:text-slate-300">
            Validasi
          </span>
        </button>

        <button
          onClick={() => onNavigateTab('input_jastip')}
          className="flex flex-col items-center gap-1 min-w-[64px] active:scale-90 transition-transform"
        >
          <div className="w-10 h-10 rounded-2xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center">
            <UtensilsCrossed className="w-5 h-5" />
          </div>
          <span className="text-[10px] font-bold text-slate-700 dark:text-slate-300">
            Jastip
          </span>
        </button>
      </div>

      {/* Paket Masuk Terbaru (Siap Diambil) */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between px-1">
          <div>
            <h3 className="font-extrabold text-sm text-slate-900 dark:text-white">
              Paket Siap Diserahkan
            </h3>
            <p className="text-[10px] text-slate-500">
              Paket reguler & jastip di rak pos
            </p>
          </div>
          <button
            onClick={() => onNavigateTab('validation')}
            className="text-[11px] font-bold text-blue-600 dark:text-blue-400 flex items-center gap-0.5 active:scale-90 transition-transform"
          >
            <span>Lihat Semua</span>
            <ArrowRight className="w-3 h-3" />
          </button>
        </div>

        {recentPackages.length === 0 ? (
          <div className="p-8 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center">
            <Package className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto mb-2" />
            <p className="text-xs font-bold text-slate-700 dark:text-slate-300">
              Tidak Ada Paket Menunggu
            </p>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Seluruh paket telah diserahkan ke santri atau asrama.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {recentPackages.map((pkg) => (
              <PackageCard
                key={pkg.id}
                pkg={pkg}
                onSelect={setSelectedPackage}
                actionLabel="Validasi"
                actionIcon={CheckCircle2}
                actionVariant="success"
                onAction={(p) => {
                  setSelectedPackage(p);
                }}
                onPrint={onOpenLabelPrint}
              />
            ))}
          </div>
        )}
      </div>

      {/* Package Detail Modal */}
      <PackageDetailModal
        pkg={selectedPackage}
        isOpen={!!selectedPackage}
        onClose={() => setSelectedPackage(null)}
        onValidate={(p) => onNavigateTab('validation')}
        onPrint={onOpenLabelPrint}
      />
    </div>
  );
};
