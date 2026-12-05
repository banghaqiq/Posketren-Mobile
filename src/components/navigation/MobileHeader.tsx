'use client';
import React, { useState, useEffect } from 'react';
import { Package, Sun, Moon, LogOut, Clock, ShieldCheck, User } from 'lucide-react';
import { Operator } from '../../types';
import { useTheme } from '../ThemeContext';

interface MobileHeaderProps {
  currentUser: Operator | null;
  onLogout: () => void;
  activeTitle?: string;
  onOpenDrawer?: () => void;
}

export const MobileHeader: React.FC<MobileHeaderProps> = ({
  currentUser,
  onLogout,
  activeTitle = 'POSKETREN NJ',
  onOpenDrawer,
}) => {
  const { theme, toggleTheme } = useTheme();
  const [timeStr, setTimeStr] = useState<string>('');

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setTimeStr(
        now.toLocaleTimeString('id-ID', {
          hour: '2-digit',
          minute: '2-digit',
        })
      );
    };
    updateTime();
    const timer = setInterval(updateTime, 10000);
    return () => clearInterval(timer);
  }, []);

  const getRoleLabel = (role?: string) => {
    switch (role) {
      case 'admin':
        return 'Admin';
      case 'keamanan':
        return 'Keamanan';
      case 'petugaspos':
      default:
        return 'Petugas';
    }
  };

  const getRoleColor = (role?: string) => {
    switch (role) {
      case 'admin':
        return 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300 border-blue-200 dark:border-blue-800';
      case 'keamanan':
        return 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300 border-rose-200 dark:border-rose-800';
      case 'petugaspos':
      default:
        return 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800';
    }
  };

  return (
    <header className="sticky top-0 left-0 right-0 z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 pt-safe">
      <div className="flex items-center justify-between h-14 px-4 max-w-md mx-auto">
        {/* Brand identity & Active Screen */}
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-blue-700 to-blue-500 text-white flex items-center justify-center shadow-md shadow-blue-500/20 shrink-0">
            <Package className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-black tracking-tight text-slate-900 dark:text-white truncate">
                POSKETREN
              </span>
              <span className="text-[10px] font-extrabold px-1.5 py-0.2 rounded-md bg-blue-600 text-white leading-tight">
                NJ
              </span>
            </div>
            <p className="text-[10px] text-slate-500 dark:text-slate-400 font-medium truncate leading-tight">
              {activeTitle}
            </p>
          </div>
        </div>

        {/* Right side: Role badge, Theme toggle & user logout */}
        <div className="flex items-center gap-2 shrink-0">
          {currentUser && (
            <span
              className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${getRoleColor(
                currentUser.role
              )}`}
            >
              {getRoleLabel(currentUser.role)}
            </span>
          )}

          {/* Theme Toggle */}
          <button
            onClick={toggleTheme}
            className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-300 active:scale-90 transition-transform"
            aria-label="Ubah Tema Gelap/Terang"
          >
            {theme === 'dark' ? (
              <Sun className="w-4 h-4 text-amber-400" />
            ) : (
              <Moon className="w-4 h-4 text-slate-600" />
            )}
          </button>

          {/* Logout button */}
          {currentUser && (
            <button
              onClick={() => {
                if (confirm('Yakin ingin keluar dari akun petugas?')) {
                  onLogout();
                }
              }}
              className="w-8 h-8 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-900 flex items-center justify-center text-rose-600 dark:text-rose-400 active:scale-90 transition-transform"
              aria-label="Keluar Akun"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
