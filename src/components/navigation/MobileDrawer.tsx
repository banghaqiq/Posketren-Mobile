'use client';
import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Users,
  UserCheck,
  UtensilsCrossed,
  RotateCcw,
  ShieldAlert,
  History,
  RefreshCw,
  Search,
  Package,
  User,
  LogOut,
  Building,
  Printer,
  ChevronRight,
} from 'lucide-react';
import { Operator, Role } from '../../types';

interface MobileDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: Operator | null;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  onLogout: () => void;
  onOpenPrinterModal?: () => void;
}

export const MobileDrawer: React.FC<MobileDrawerProps> = ({
  isOpen,
  onClose,
  currentUser,
  activeTab,
  setActiveTab,
  onLogout,
  onOpenPrinterModal,
}) => {
  const userRole = currentUser?.role || 'petugaspos';

  const menuItems = [
    {
      id: 'input_jastip',
      label: 'Layanan Jastip 24 Jam',
      icon: UtensilsCrossed,
      roles: ['admin', 'petugaspos'],
      color: 'text-amber-600 bg-amber-50 dark:bg-amber-950/60 dark:text-amber-400',
    },
    {
      id: 'confiscated',
      label: 'Log Penyitaan Keamanan',
      icon: ShieldAlert,
      roles: ['admin', 'keamanan'],
      color: 'text-rose-600 bg-rose-50 dark:bg-rose-950/60 dark:text-rose-400',
    },
    {
      id: 'rts',
      label: 'Protokol RTS (Return To Sender)',
      icon: RotateCcw,
      roles: ['admin', 'petugaspos'],
      color: 'text-orange-600 bg-orange-50 dark:bg-orange-950/60 dark:text-orange-400',
    },
    {
      id: 'students',
      label: 'Basis Data Santri',
      icon: Users,
      roles: ['admin'],
      color: 'text-blue-600 bg-blue-50 dark:bg-blue-950/60 dark:text-blue-400',
    },
    {
      id: 'operators',
      label: 'Manajemen Staf & Keamanan',
      icon: UserCheck,
      roles: ['admin'],
      color: 'text-indigo-600 bg-indigo-50 dark:bg-indigo-950/60 dark:text-indigo-400',
    },
    {
      id: 'logs',
      label: 'Catatan Audit Aktivitas',
      icon: History,
      roles: ['admin', 'petugaspos', 'keamanan'],
      color: 'text-slate-600 bg-slate-100 dark:bg-slate-800 dark:text-slate-300',
    },
    {
      id: 'sync',
      label: 'Sinkronisasi Server Pusat (SIM)',
      icon: RefreshCw,
      roles: ['admin'],
      color: 'text-teal-600 bg-teal-50 dark:bg-teal-950/60 dark:text-teal-400',
    },
  ];

  const filteredItems = menuItems.filter((item) =>
    item.roles.includes(userRole)
  );

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          {/* Backdrop Dim */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm"
          />

          {/* Drawer Sheet */}
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 300 }}
            className="relative w-[85%] max-w-sm h-full bg-white dark:bg-slate-900 shadow-2xl flex flex-col z-10 pt-safe pb-safe"
          >
            {/* Header Drawer */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-blue-600 text-white flex items-center justify-center font-black text-xs shadow-md shadow-blue-600/20">
                  NJ
                </div>
                <div>
                  <h3 className="font-extrabold text-sm text-slate-900 dark:text-white leading-tight">
                    Menu & Master Data
                  </h3>
                  <p className="text-[10px] text-slate-500">POSKETREN Nurul Jadid</p>
                </div>
              </div>
              <button
                onClick={onClose}
                className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-500 hover:text-slate-900 dark:hover:text-white active:scale-90 transition-transform"
                aria-label="Tutup Menu"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* User Profile Card */}
            {currentUser && (
              <div className="mx-4 mt-4 p-3.5 rounded-2xl bg-gradient-to-br from-slate-50 to-blue-50/40 dark:from-slate-800/80 dark:to-slate-800/40 border border-slate-200/80 dark:border-slate-700/80">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center font-bold text-sm shadow-sm shrink-0">
                    {currentUser.name.charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                      {currentUser.name}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono truncate">
                      @{currentUser.username}
                    </p>
                    {currentUser.wilayah && (
                      <div className="flex items-center gap-1 mt-1 text-[10px] font-medium text-blue-700 dark:text-blue-300">
                        <Building className="w-3 h-3 shrink-0" />
                        <span className="truncate">{currentUser.wilayah}</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Menu List */}
            <div className="flex-1 overflow-y-auto px-4 py-4 space-y-1.5">
              <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider px-2 mb-2">
                Modul Sistem
              </p>

              {filteredItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;

                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      setActiveTab(item.id);
                      onClose();
                    }}
                    className={`w-full flex items-center justify-between p-3 rounded-2xl text-xs font-medium transition-all active:scale-[0.98] ${
                      isActive
                        ? 'bg-blue-600 text-white font-bold shadow-md shadow-blue-600/20'
                        : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                          isActive
                            ? 'bg-white/20 text-white'
                            : item.color
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                      </div>
                      <span className="truncate">{item.label}</span>
                    </div>
                    <ChevronRight className={`w-4 h-4 opacity-50 shrink-0 ${isActive ? 'text-white' : ''}`} />
                  </button>
                );
              })}

              {onOpenPrinterModal && (
                <div className="pt-3 pb-1 border-t border-slate-100 dark:border-slate-800 my-2">
                  <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider px-2 mb-2">
                    Layanan & Perangkat
                  </p>

                  {/* Thermal Printer Settings Trigger */}
                  <button
                    onClick={() => {
                      onOpenPrinterModal();
                      onClose();
                    }}
                    className="w-full flex items-center justify-between p-3 rounded-2xl text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-[0.98]"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-xl bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 flex items-center justify-center">
                        <Printer className="w-4 h-4" />
                      </div>
                      <span>Printer Termal Blueprint</span>
                    </div>
                    <ChevronRight className="w-4 h-4 opacity-50" />
                  </button>
                </div>
              )}
            </div>

            {/* Footer Drawer */}
            <div className="p-4 border-t border-slate-100 dark:border-slate-800">
              <button
                onClick={() => {
                  onClose();
                  onLogout();
                }}
                className="w-full py-3 px-4 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 text-rose-600 dark:text-rose-400 text-xs font-bold flex items-center justify-center gap-2 active:scale-95 transition-transform"
              >
                <LogOut className="w-4 h-4" />
                <span>Keluar Akun Petugas</span>
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
