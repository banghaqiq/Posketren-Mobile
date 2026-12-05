'use client';
import React from 'react';
import {
  LayoutDashboard,
  PackagePlus,
  CheckCircle2,
  FileSpreadsheet,
  ShieldAlert,
  Menu,
} from 'lucide-react';
import { Role } from '../../types';

interface BottomNavProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  userRole?: Role;
  packageCounts?: {
    active?: number;
    jastip?: number;
    confiscated?: number;
    expired?: number;
  };
  onOpenDrawer: () => void;
}

export const BottomNav: React.FC<BottomNavProps> = ({
  activeTab,
  setActiveTab,
  userRole = 'petugaspos',
  packageCounts = {},
  onOpenDrawer,
}) => {
  // Navigation tabs customized for thumb zone ergonomics
  const getNavItems = () => {
    if (userRole === 'keamanan') {
      return [
        {
          id: 'dashboard',
          label: 'Beranda',
          icon: LayoutDashboard,
        },
        {
          id: 'validation',
          label: 'Validasi',
          icon: CheckCircle2,
          badge: packageCounts.active,
        },
        {
          id: 'confiscated',
          label: 'Sita',
          icon: ShieldAlert,
          badge: packageCounts.confiscated,
        },
        {
          id: 'manifest',
          label: 'Manifest',
          icon: FileSpreadsheet,
        },
        {
          id: '__drawer__',
          label: 'Menu',
          icon: Menu,
          isAction: true,
        },
      ];
    }

    // Default: admin & petugaspos
    return [
      {
        id: 'dashboard',
        label: 'Beranda',
        icon: LayoutDashboard,
      },
      {
        id: 'input_reguler',
        label: 'Terima',
        icon: PackagePlus,
      },
      {
        id: 'validation',
        label: 'Validasi',
        icon: CheckCircle2,
        badge: packageCounts.active,
      },
      {
        id: 'manifest',
        label: 'Manifest',
        icon: FileSpreadsheet,
      },
      {
        id: '__drawer__',
        label: 'Menu',
        icon: Menu,
        isAction: true,
      },
    ];
  };

  const navItems = getNavItems();

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-lg border-t border-slate-200 dark:border-slate-800 pb-safe shadow-[0_-4px_20px_rgba(0,0,0,0.06)]">
      <div className="flex items-center justify-around h-16 max-w-md mx-auto px-2">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive =
            activeTab === item.id ||
            (item.id === 'input_reguler' && activeTab === 'input_jastip');

          return (
            <button
              key={item.id}
              onClick={() => {
                if (item.isAction) {
                  onOpenDrawer();
                } else {
                  setActiveTab(item.id);
                }
              }}
              className={`relative flex flex-col items-center justify-center flex-1 h-full py-1 min-w-[56px] min-h-[48px] rounded-2xl transition-all duration-150 active:scale-95 ${
                isActive
                  ? 'text-blue-600 dark:text-blue-400 font-bold'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
              aria-label={item.label}
            >
              {/* Active pill background effect */}
              {isActive && (
                <span className="absolute top-1.5 w-10 h-8 bg-blue-50 dark:bg-blue-950/70 rounded-full -z-10 animate-fade-in" />
              )}

              <div className="relative">
                <Icon className={`w-5 h-5 transition-transform ${isActive ? 'scale-110' : ''}`} />
                {!!item.badge && item.badge > 0 && (
                  <span className="absolute -top-1 -right-2 min-w-[16px] h-4 px-1 flex items-center justify-center text-[9px] font-black text-white bg-rose-600 rounded-full border-2 border-white dark:border-slate-900 shadow-sm animate-pulse">
                    {item.badge > 99 ? '99+' : item.badge}
                  </span>
                )}
              </div>

              <span className={`text-[10px] mt-1 tracking-tight ${isActive ? 'font-bold' : 'font-medium'}`}>
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
