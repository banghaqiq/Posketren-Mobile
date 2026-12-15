import React, { useCallback, useEffect, useState } from 'react';
import {
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  CheckCircle2,
  Clock,
  Package,
  PackagePlus,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  TrendingUp,
  UtensilsCrossed,
} from 'lucide-react-native';
import { analyticsApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { DashboardStats, PackageItem } from '../types';
import { KeyboardScreen } from '../components/ui/FormFields';
import { PackageCard } from '../components/ui/PackageCard';
import { PackageDetailModal } from '../components/modal/PackageDetailModal';
import { RADIUS, SPACING } from '../constants/theme';

interface DashboardScreenProps {
  onNavigateTab: (tab: string) => void;
  onOpenLabelPrint: (pkg: PackageItem) => void;
}

export const DashboardScreen: React.FC<DashboardScreenProps> = ({
  onNavigateTab,
  onOpenLabelPrint,
}) => {
  const { currentUser, refreshCounts } = useAuth();
  const { colors } = useTheme();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedPkg, setSelectedPkg] = useState<PackageItem | null>(null);

  const loadData = useCallback(async () => {
    await Promise.resolve();
    setLoading(true);
    try {
      const data = await analyticsApi.getStats();
      setStats(data);
      refreshCounts();
    } catch {
      // handled silently with empty/cached state
    } finally {
      setLoading(false);
    }
  }, [refreshCounts]);

  useEffect(() => {
    const t = setTimeout(() => {
      void loadData();
    }, 0);
    return () => clearTimeout(t);
  }, [loadData]);

  const kpi = stats?.kpi;
  const recentPackages = stats?.recentPackages || [];

  const statTiles = [
    {
      label: 'Total Paket',
      value: kpi?.totalPackages ?? 0,
      color: colors.primary,
      bg: colors.primarySoft,
      icon: Package,
    },
    {
      label: 'Masuk Hari Ini',
      value: kpi?.todayIncoming ?? 0,
      color: colors.indigo,
      bg: colors.indigoSoft,
      icon: TrendingUp,
    },
    {
      label: 'Di Pos / Asrama',
      value: kpi?.activePackages ?? 0,
      color: colors.warning,
      bg: colors.warningSoft,
      icon: Clock,
    },
    {
      label: 'Sudah Diterima',
      value: kpi?.delivered ?? 0,
      color: colors.success,
      bg: colors.successSoft,
      icon: CheckCircle2,
    },
    {
      label: 'Disita Keamanan',
      value: kpi?.confiscated ?? 0,
      color: colors.danger,
      bg: colors.dangerSoft,
      icon: ShieldAlert,
    },
    {
      label: 'Kadaluarsa / RTS',
      value: (kpi?.expired ?? 0) + (kpi?.returnedRts ?? 0),
      color: colors.orange,
      bg: colors.orangeSoft,
      icon: RotateCcw,
    },
  ];

  return (
    <KeyboardScreen
      refreshControl={<RefreshControl refreshing={loading} onRefresh={loadData} />}
    >
      {/* Hero Banner */}
      <View style={[styles.banner, { backgroundColor: colors.primaryDark }]}>
        <View style={styles.bannerTop}>
          <View style={styles.pill}>
            <Text style={styles.pillText}>POSKETREN NJ</Text>
          </View>
          <Pressable
            onPress={loadData}
            style={styles.refreshBtn}
            accessibilityLabel="Segarkan Data Dashboard"
          >
            <RefreshCw size={16} color="#ffffff" />
          </Pressable>
        </View>

        <Text style={styles.welcomeTitle}>
          Ahlan wa Sahlan, {currentUser?.name || 'Petugas'}
        </Text>
        <Text style={styles.welcomeSub}>
          {currentUser?.role === 'keamanan'
            ? `Posko Keamanan: ${currentUser?.wilayah || 'Semua Wilayah'}`
            : 'Kelola penerimaan paket, jastip, dan serah terima santri secara real-time.'}
        </Text>

        <View style={styles.quickRow}>
          <Pressable
            onPress={() => onNavigateTab('validation')}
            style={styles.quickWhiteBtn}
          >
            <CheckCircle2 size={16} color="#059669" />
            <Text style={styles.quickWhiteText}>Scan Validasi</Text>
          </Pressable>

          {currentUser?.role !== 'keamanan' ? (
            <Pressable
              onPress={() => onNavigateTab('input_reguler')}
              style={styles.quickGhostBtn}
            >
              <PackagePlus size={16} color="#ffffff" />
              <Text style={styles.quickGhostText}>Input Paket</Text>
            </Pressable>
          ) : (
            <Pressable
              onPress={() => onNavigateTab('confiscated')}
              style={styles.quickGhostBtn}
            >
              <ShieldAlert size={16} color="#fecdd3" />
              <Text style={styles.quickGhostText}>Log Sitaan</Text>
            </Pressable>
          )}
        </View>
      </View>

      {/* Secondary Quick Shortcut for Jastip */}
      {currentUser?.role !== 'keamanan' && (
        <Pressable
          onPress={() => onNavigateTab('input_jastip')}
          style={[
            styles.jastipBanner,
            { backgroundColor: colors.warningSoft, borderColor: colors.warning },
          ]}
        >
          <UtensilsCrossed size={18} color={colors.warning} />
          <View style={styles.jastipTextWrap}>
            <Text style={[styles.jastipTitle, { color: colors.text }]}>
              Layanan Jastip (24 Jam) • {kpi?.jastip ?? 0} Paket
            </Text>
            <Text style={[styles.jastipSub, { color: colors.textSecondary }]}>
              Catat cepat titipan makanan & barang cepat saji
            </Text>
          </View>
        </Pressable>
      )}

      {/* KPI Grid */}
      <View style={styles.kpiGrid}>
        {statTiles.map((tile) => {
          const Icon = tile.icon;
          return (
            <View
              key={tile.label}
              style={[
                styles.kpiCard,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <View style={[styles.kpiIcon, { backgroundColor: tile.bg }]}>
                <Icon size={16} color={tile.color} />
              </View>
              <Text style={[styles.kpiVal, { color: colors.text }]}>{tile.value}</Text>
              <Text style={[styles.kpiLabel, { color: colors.textMuted }]} numberOfLines={1}>
                {tile.label}
              </Text>
            </View>
          );
        })}
      </View>

      {/* Recent Packages */}
      <View style={styles.sectionHeader}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Paket Terbaru</Text>
        <Pressable onPress={() => onNavigateTab('manifest')} hitSlop={8}>
          <Text style={[styles.seeAll, { color: colors.primary }]}>Lihat Manifest</Text>
        </Pressable>
      </View>

      {recentPackages.length === 0 ? (
        <View
          style={[
            styles.emptyBox,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.emptyText, { color: colors.textMuted }]}>
            {loading ? 'Memuat data KPI...' : 'Belum ada paket masuk.'}
          </Text>
        </View>
      ) : (
        recentPackages.slice(0, 6).map((pkg) => (
          <PackageCard
            key={pkg.id}
            pkg={pkg}
            onSelect={setSelectedPkg}
            onPrint={onOpenLabelPrint}
          />
        ))
      )}

      <PackageDetailModal
        pkg={selectedPkg}
        isOpen={!!selectedPkg}
        onClose={() => setSelectedPkg(null)}
        onPrint={onOpenLabelPrint}
        onValidate={() => onNavigateTab('validation')}
      />
    </KeyboardScreen>
  );
};

const styles = StyleSheet.create({
  banner: {
    borderRadius: RADIUS.xxl,
    padding: SPACING.xl,
    gap: 10,
  },
  bannerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  pill: {
    backgroundColor: 'rgba(255,255,255,0.18)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.full,
  },
  pillText: { color: '#ffffff', fontSize: 10, fontWeight: '900', letterSpacing: 0.5 },
  refreshBtn: {
    width: 40,
    height: 40,
    borderRadius: RADIUS.full,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  welcomeTitle: { color: '#ffffff', fontSize: 17, fontWeight: '900' },
  welcomeSub: { color: '#dbeafe', fontSize: 12, lineHeight: 17 },
  quickRow: { flexDirection: 'row', gap: 10, marginTop: 6 },
  quickWhiteBtn: {
    flex: 1,
    minHeight: 44,
    borderRadius: RADIUS.md,
    backgroundColor: '#ffffff',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  quickWhiteText: { color: '#1e3a8a', fontSize: 12, fontWeight: '800' },
  quickGhostBtn: {
    flex: 1,
    minHeight: 44,
    borderRadius: RADIUS.md,
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.28)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  quickGhostText: { color: '#ffffff', fontSize: 12, fontWeight: '800' },
  jastipBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
  },
  jastipTextWrap: { flex: 1 },
  jastipTitle: { fontSize: 13, fontWeight: '800' },
  jastipSub: { fontSize: 11, marginTop: 2 },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  kpiCard: {
    width: '48.5%',
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    padding: 14,
    gap: 6,
  },
  kpiIcon: {
    width: 32,
    height: 32,
    borderRadius: RADIUS.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  kpiVal: { fontSize: 20, fontWeight: '900' },
  kpiLabel: { fontSize: 11, fontWeight: '700' },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  sectionTitle: { fontSize: 15, fontWeight: '800' },
  seeAll: { fontSize: 12, fontWeight: '700' },
  emptyBox: {
    padding: 24,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    alignItems: 'center',
  },
  emptyText: { fontSize: 12, fontWeight: '600' },
});
