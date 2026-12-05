'use client';

import React, { useState, useEffect } from 'react';
import dynamic from 'next/dynamic';
import { ToastProvider, useToast } from '../components/Toast';
import { ThemeProvider } from '../components/ThemeContext';
import { MobileHeader } from '../components/navigation/MobileHeader';
import { BottomNav } from '../components/navigation/BottomNav';
import { MobileDrawer } from '../components/navigation/MobileDrawer';
import { CameraScannerModal } from '../components/modal/CameraScannerModal';
import { PackageDetailModal } from '../components/modal/PackageDetailModal';
import { MobileLabelPrintModal } from '../components/modal/MobileLabelPrintModal';
import { ShieldAlert, Package } from 'lucide-react';
import { authApi, analyticsApi, packagesApi } from '../lib/api';
import { Operator, PackageItem } from '../types';

const ViewLoading = () => (
  <div className="flex flex-col items-center justify-center p-12 space-y-3">
    <div className="w-8 h-8 border-3 border-emerald-600 border-t-transparent rounded-full animate-spin" />
    <span className="text-xs text-gray-400 font-medium">Memuat modul mobile...</span>
  </div>
);

// Access Denied Fallback for Role Enforcement
const AccessDeniedView: React.FC<{ tabName: string }> = ({ tabName }) => (
  <div className="bg-white dark:bg-gray-800 rounded-3xl border border-rose-200 dark:border-rose-900/40 p-8 text-center max-w-sm mx-auto mt-8 shadow-sm">
    <div className="w-14 h-14 rounded-2xl bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 mx-auto flex items-center justify-center mb-3">
      <ShieldAlert className="w-8 h-8" />
    </div>
    <h3 className="font-extrabold text-base text-gray-900 dark:text-white">
      Akses Ditolak (403)
    </h3>
    <p className="text-xs text-gray-500 dark:text-gray-400 mt-2 leading-relaxed">
      Peran akun Anda tidak memiliki hak akses ke modul <strong>{tabName}</strong>.
    </p>
  </div>
);

// RBAC Allowed Tabs Allowlist
const ROLE_ALLOWED_TABS: Record<string, string[]> = {
  admin: [
    'dashboard',
    'input_reguler',
    'input_jastip',
    'validation',
    'confiscated',
    'rts',
    'manifest',
    'students',
    'operators',
    'sync',
    'logs',
  ],
  petugaspos: [
    'dashboard',
    'input_reguler',
    'input_jastip',
    'validation',
    'manifest',
  ],
  keamanan: [
    'dashboard',
    'validation',
    'confiscated',
    'rts',
    'manifest',
  ],
};

// Dynamic View Imports
const MobileLoginView = dynamic(
  () => import('../components/views/MobileLoginView').then((m) => m.MobileLoginView),
  { ssr: false, loading: () => <ViewLoading /> }
);

const MobileDashboardView = dynamic(
  () =>
    import('../components/views/MobileDashboardView').then(
      (m) => m.MobileDashboardView
    ),
  { ssr: false, loading: () => <ViewLoading /> }
);

const MobilePaketMasukRegulerView = dynamic(
  () =>
    import('../components/views/MobilePaketMasukRegulerView').then(
      (m) => m.MobilePaketMasukRegulerView
    ),
  { ssr: false, loading: () => <ViewLoading /> }
);

const MobilePaketMasukJastipView = dynamic(
  () =>
    import('../components/views/MobilePaketMasukJastipView').then(
      (m) => m.MobilePaketMasukJastipView
    ),
  { ssr: false, loading: () => <ViewLoading /> }
);

const MobileValidationView = dynamic(
  () =>
    import('../components/views/MobileValidationView').then(
      (m) => m.MobileValidationView
    ),
  { ssr: false, loading: () => <ViewLoading /> }
);

const MobileManifestView = dynamic(
  () =>
    import('../components/views/MobileManifestView').then(
      (m) => m.MobileManifestView
    ),
  { ssr: false, loading: () => <ViewLoading /> }
);

const MobileConfiscatedView = dynamic(
  () =>
    import('../components/views/MobileConfiscatedView').then(
      (m) => m.MobileConfiscatedView
    ),
  { ssr: false, loading: () => <ViewLoading /> }
);

const MobileRtsView = dynamic(
  () => import('../components/views/MobileRtsView').then((m) => m.MobileRtsView),
  { ssr: false, loading: () => <ViewLoading /> }
);

const MobileStudentsView = dynamic(
  () =>
    import('../components/views/MobileStudentsView').then(
      (m) => m.MobileStudentsView
    ),
  { ssr: false, loading: () => <ViewLoading /> }
);

const MobileOperatorsView = dynamic(
  () =>
    import('../components/views/MobileOperatorsView').then(
      (m) => m.MobileOperatorsView
    ),
  { ssr: false, loading: () => <ViewLoading /> }
);

const MobileApiConfigView = dynamic(
  () =>
    import('../components/views/MobileApiConfigView').then(
      (m) => m.MobileApiConfigView
    ),
  { ssr: false, loading: () => <ViewLoading /> }
);

const MobileActivityLogsView = dynamic(
  () =>
    import('../components/views/MobileActivityLogsView').then(
      (m) => m.MobileActivityLogsView
    ),
  { ssr: false, loading: () => <ViewLoading /> }
);

function MobileAppInner() {
  const [currentUser, setCurrentUser] = useState<Operator | null>(null);
  const [viewMode, setViewMode] = useState<'login' | 'app'>('login');
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [loadingInitial, setLoadingInitial] = useState(true);

  // Modals & Drawers
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [selectedDetailPackage, setSelectedDetailPackage] = useState<PackageItem | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [printablePackage, setPrintablePackage] = useState<PackageItem | null>(null);
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);

  // Badge counts
  const [packageCounts, setPackageCounts] = useState<{
    active?: number;
    jastip?: number;
    confiscated?: number;
    expired?: number;
  }>({});

  // Check auth session
  useEffect(() => {
    const user = authApi.getCurrentUser();
    if (user) {
      setCurrentUser(user);
      setViewMode('app');
    }
    setLoadingInitial(false);
  }, []);

  // Fetch badge counts
  const refreshStats = async () => {
    if (!currentUser) return;
    try {
      const stats = await analyticsApi.getStats();
      setPackageCounts({
        active: stats?.kpi?.activePackages || stats?.packagesReady || 0,
        jastip: stats?.kpi?.jastip || stats?.jastipToday || 0,
        confiscated: stats?.kpi?.confiscated || stats?.confiscatedTotal || 0,
        expired: stats?.kpi?.expired || stats?.expiredUnclaimed || 0,
      });
    } catch {
      // Ignore
    }
  };

  useEffect(() => {
    if (currentUser) {
      refreshStats();
    }
  }, [currentUser, activeTab]);

  const handleLoginSuccess = (user: Operator) => {
    setCurrentUser(user);
    setViewMode('app');
    setActiveTab('dashboard');
  };

  const handleLogout = async () => {
    try {
      await authApi.logout();
    } catch {
      // Ignore
    }
    setCurrentUser(null);
    setViewMode('login');
    setIsDrawerOpen(false);
  };

  const handleOpenDetail = (pkg: PackageItem) => {
    setSelectedDetailPackage(pkg);
    setIsDetailOpen(true);
  };

  const handleOpenPrint = (pkg: PackageItem) => {
    setPrintablePackage(pkg);
    setIsPrintModalOpen(true);
  };

  const handleScanGlobalSuccess = async (code: string) => {
    setIsScannerOpen(false);
    try {
      const pkg = await packagesApi.getByTrackingNumber(code);
      handleOpenDetail(pkg);
    } catch {
      alert(`Paket dengan kode ${code} tidak ditemukan!`);
    }
  };

  // Check role authorization for tab
  const isTabAllowed = (tab: string): boolean => {
    if (!currentUser) return false;
    const allowed = ROLE_ALLOWED_TABS[currentUser.role] || [];
    return allowed.includes(tab);
  };

  if (loadingInitial) {
    return <ViewLoading />;
  }

  // 1. PETUGAS LOGIN VIEW
  if (viewMode === 'login') {
    return (
      <MobileLoginView
        onLoginSuccess={handleLoginSuccess}
      />
    );
  }

  // 2. AUTHENTICATED MOBILE APP
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 text-gray-900 dark:text-gray-100 flex flex-col justify-between">
      {/* Mobile Top Header */}
      <MobileHeader
        currentUser={currentUser}
        onOpenDrawer={() => setIsDrawerOpen(true)}
        onLogout={handleLogout}
      />

      {/* Main View Area */}
      <main className="flex-1 px-3.5 py-3 max-w-lg mx-auto w-full">
        {!isTabAllowed(activeTab) ? (
          <AccessDeniedView tabName={activeTab} />
        ) : (
          <>
            {activeTab === 'dashboard' && (
              <MobileDashboardView
                currentUser={currentUser}
                onNavigateTab={(tabId: string) => setActiveTab(tabId)}
                onOpenLabelPrint={handleOpenPrint}
              />
            )}
            {activeTab === 'input_reguler' && (
              <MobilePaketMasukRegulerView
                onOpenLabelPrint={handleOpenPrint}
              />
            )}
            {activeTab === 'input_jastip' && (
              <MobilePaketMasukJastipView
                onOpenLabelPrint={handleOpenPrint}
              />
            )}
            {activeTab === 'validation' && (
              <MobileValidationView
                currentUser={currentUser}
                onOpenLabelPrint={handleOpenPrint}
              />
            )}
            {activeTab === 'manifest' && (
              <MobileManifestView
                currentUser={currentUser}
                onOpenLabelPrint={handleOpenPrint}
              />
            )}
            {activeTab === 'confiscated' && (
              <MobileConfiscatedView currentUser={currentUser} />
            )}
            {activeTab === 'rts' && (
              <MobileRtsView currentUser={currentUser} />
            )}
            {activeTab === 'students' && <MobileStudentsView />}
            {activeTab === 'operators' && (
              <MobileOperatorsView currentUser={currentUser} />
            )}
            {activeTab === 'sync' && <MobileApiConfigView />}
            {activeTab === 'logs' && (
              <MobileActivityLogsView currentUser={currentUser} />
            )}
          </>
        )}
      </main>

      {/* Thumb-Zone Bottom Navigation */}
      <BottomNav
        activeTab={activeTab}
        setActiveTab={(tab: string) => setActiveTab(tab)}
        userRole={currentUser?.role}
        packageCounts={packageCounts}
        onOpenDrawer={() => setIsDrawerOpen(true)}
      />

      {/* Slide-over Side Drawer for secondary modules */}
      <MobileDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        activeTab={activeTab}
        setActiveTab={(tab: string) => {
          setActiveTab(tab);
          setIsDrawerOpen(false);
        }}
        currentUser={currentUser}
        onLogout={handleLogout}
      />

      {/* Global Camera Scanner Modal */}
      <CameraScannerModal
        isOpen={isScannerOpen}
        onClose={() => setIsScannerOpen(false)}
        onScanSuccess={handleScanGlobalSuccess}
      />

      {/* Package Detail Modal */}
      <PackageDetailModal
        isOpen={isDetailOpen}
        onClose={() => setIsDetailOpen(false)}
        pkg={selectedDetailPackage}
        onPrint={handleOpenPrint}
      />

      {/* Thermal Label Print Modal */}
      <MobileLabelPrintModal
        isOpen={isPrintModalOpen}
        onClose={() => setIsPrintModalOpen(false)}
        pkg={printablePackage}
      />
    </div>
  );
}

export default function MobilePage() {
  return <MobileAppInner />;
}
