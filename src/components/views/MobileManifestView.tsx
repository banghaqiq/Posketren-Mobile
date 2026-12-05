'use client';
import React, { useState, useEffect } from 'react';
import {
  FileSpreadsheet,
  Search,
  Package,
  MapPin,
  Calendar,
  CheckCircle2,
  Printer,
  ChevronRight,
  Filter,
} from 'lucide-react';
import { packagesApi, wilayahApi } from '../../lib/api';
import { Operator, PackageItem } from '../../types';
import { PackageCard } from '../ui/PackageCard';
import { PackageDetailModal } from '../modal/PackageDetailModal';
import { useToast } from '../Toast';

interface MobileManifestViewProps {
  currentUser: Operator | null;
  onOpenLabelPrint?: (pkg: PackageItem) => void;
}

export const MobileManifestView: React.FC<MobileManifestViewProps> = ({
  currentUser,
  onOpenLabelPrint,
}) => {
  const [packages, setPackages] = useState<PackageItem[]>([]);
  const [wilayahList, setWilayahList] = useState<string[]>([]);
  const [selectedWilayah, setSelectedWilayah] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(false);
  const [selectedDetailPackage, setSelectedDetailPackage] = useState<PackageItem | null>(null);

  const { showToast } = useToast();

  useEffect(() => {
    // Load authentic wilayah list from protected backend
    wilayahApi
      .getNames()
      .then((names) => {
        setWilayahList(names);
        if (currentUser?.role === 'keamanan' && currentUser.wilayah) {
          setSelectedWilayah(currentUser.wilayah);
        }
      })
      .catch(console.error);
  }, [currentUser]);

  const fetchPackages = async () => {
    setLoading(true);
    try {
      const data = await packagesApi.getAll({
        search: searchQuery.trim() || undefined,
        status: statusFilter === 'all' ? undefined : statusFilter,
        wilayah: selectedWilayah === 'all' ? undefined : selectedWilayah,
      });
      setPackages(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPackages();
  }, [selectedWilayah, statusFilter, searchQuery]);

  return (
    <div className="space-y-4 pb-20">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-black text-slate-900 dark:text-white">
            Manifest Wilayah Asrama
          </h2>
          <p className="text-[11px] text-slate-500">
            Rekap paket per posko asrama santri
          </p>
        </div>
        <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
          {packages.length} Paket
        </span>
      </div>

      {/* Horizontal Scrollable Wilayah Filter Pills */}
      {currentUser?.role !== 'keamanan' && (
        <div className="overflow-x-auto no-scrollbar -mx-4 px-4 flex items-center gap-1.5 py-1">
          <button
            onClick={() => setSelectedWilayah('all')}
            className={`px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap shrink-0 transition-all ${
              selectedWilayah === 'all'
                ? 'bg-blue-600 text-white shadow-md shadow-blue-600/20'
                : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800'
            }`}
          >
            Semua Wilayah
          </button>
          {wilayahList.map((w) => {
            const isSelected = selectedWilayah === w;
            const shortName = w.replace('Wilayah ', '');
            return (
              <button
                key={w}
                onClick={() => setSelectedWilayah(w)}
                className={`px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap shrink-0 transition-all ${
                  isSelected
                    ? 'bg-blue-600 text-white shadow-md shadow-blue-600/20'
                    : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800'
                }`}
              >
                {shortName}
              </button>
            );
          })}
        </div>
      )}

      {/* Search & Status Filter */}
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          <input
            type="text"
            placeholder="Cari resi / nama santri..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3.5 py-2 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:border-blue-500 text-slate-900 dark:text-white"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 text-xs font-semibold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-800 dark:text-slate-200 shrink-0"
        >
          <option value="all">Semua Status</option>
          <option value="diterima_petugas">Di Pos</option>
          <option value="diterima_pengurus">Di Asrama</option>
          <option value="telah_diterima">Selesai</option>
          <option value="disita">Disita</option>
        </select>
      </div>

      {/* Packages List */}
      <div className="space-y-2.5">
        {loading ? (
          <div className="p-12 text-center text-xs font-semibold text-slate-400">
            Memuat manifest wilayah...
          </div>
        ) : packages.length === 0 ? (
          <div className="p-8 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center">
            <FileSpreadsheet className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto mb-2" />
            <p className="text-xs font-bold text-slate-700 dark:text-slate-300">
              Tidak Ada Paket Pada Wilayah Ini
            </p>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Pilih wilayah lain atau ubah status filter.
            </p>
          </div>
        ) : (
          packages.map((pkg) => (
            <PackageCard
              key={pkg.id}
              pkg={pkg}
              onSelect={setSelectedDetailPackage}
              onPrint={onOpenLabelPrint}
            />
          ))
        )}
      </div>

      {/* Detail Modal */}
      <PackageDetailModal
        pkg={selectedDetailPackage}
        isOpen={!!selectedDetailPackage}
        onClose={() => setSelectedDetailPackage(null)}
        onPrint={onOpenLabelPrint}
      />
    </div>
  );
};
