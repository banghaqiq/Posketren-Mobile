import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { FileSpreadsheet, Search, Trash2 } from 'lucide-react-native';
import { packagesApi, wilayahApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import { useDebounce } from '../hooks/useDebounce';
import { PackageItem } from '../types';
import { AppInput, ChipGroup } from '../components/ui/FormFields';
import { PackageCard } from '../components/ui/PackageCard';
import { PackageDetailModal } from '../components/modal/PackageDetailModal';
import { RADIUS, SPACING } from '../constants/theme';

interface ManifestScreenProps {
  onOpenLabelPrint: (pkg: PackageItem) => void;
  onNavigateTab: (tab: string) => void;
}

export const ManifestScreen: React.FC<ManifestScreenProps> = ({
  onOpenLabelPrint,
  onNavigateTab,
}) => {
  const { currentUser, refreshCounts } = useAuth();
  const { colors } = useTheme();
  const { showToast } = useToast();

  const [packages, setPackages] = useState<PackageItem[]>([]);
  const [wilayahList, setWilayahList] = useState<string[]>([]);
  const [selectedWilayah, setSelectedWilayah] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const debouncedSearch = useDebounce(searchQuery, 350);
  const [loading, setLoading] = useState(false);
  const [detailPkg, setDetailPkg] = useState<PackageItem | null>(null);

  useEffect(() => {
    wilayahApi
      .getNames()
      .then((names) => {
        setWilayahList(names);
        if (currentUser?.role === 'keamanan' && currentUser.wilayah) {
          setSelectedWilayah(currentUser.wilayah);
        }
      })
      .catch(() => {});
  }, [currentUser]);

  const fetchPackages = useCallback(async () => {
    await Promise.resolve();
    setLoading(true);
    try {
      const data = await packagesApi.getAll({
        search: debouncedSearch.trim() || undefined,
        status: statusFilter === 'all' ? undefined : statusFilter,
        type: typeFilter === 'all' ? undefined : typeFilter,
        wilayah: selectedWilayah === 'all' ? undefined : selectedWilayah,
      });
      setPackages(data);
    } catch {
      showToast('Gagal memuat manifest paket', 'error');
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, statusFilter, typeFilter, selectedWilayah, showToast]);

  useEffect(() => {
    const t = setTimeout(() => {
      void fetchPackages();
    }, 0);
    return () => clearTimeout(t);
  }, [fetchPackages]);

  const handleDeletePackage = (pkg: PackageItem) => {
    Alert.alert(
      'Hapus Paket Permanen',
      `Hapus paket ${pkg.trackingNumber} (${pkg.recipientName})?`,
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Hapus',
          style: 'destructive',
          onPress: async () => {
            try {
              await packagesApi.delete(pkg.id);
              showToast(`Paket ${pkg.id} dihapus`, 'success');
              setDetailPkg(null);
              fetchPackages();
              refreshCounts();
            } catch (err: any) {
              showToast(err?.response?.data?.message || 'Gagal menghapus paket', 'error');
            }
          },
        },
      ]
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <FlatList
        data={packages}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={fetchPackages} />}
        ListHeaderComponent={
          <View style={styles.headerWrap}>
            <View style={styles.titleRow}>
              <View>
                <Text style={[styles.title, { color: colors.text }]}>Manifest Ekspedisi</Text>
                <Text style={[styles.sub, { color: colors.textMuted }]}>
                  {currentUser?.role === 'keamanan'
                    ? `Wilayah: ${currentUser?.wilayah || '-'}`
                    : 'Rekap paket seluruh posko & asrama'}
                </Text>
              </View>
              <View style={[styles.countBadge, { backgroundColor: colors.indigoSoft }]}>
                <Text style={[styles.countText, { color: colors.indigo }]}>
                  {packages.length} Paket
                </Text>
              </View>
            </View>

            <AppInput
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="Cari resi, ID paket, atau nama santri..."
              rightElement={<Search size={17} color={colors.textMuted} />}
            />

            {currentUser?.role !== 'keamanan' && wilayahList.length > 0 && (
              <ChipGroup
                selected={selectedWilayah}
                onSelect={setSelectedWilayah}
                options={[
                  { label: 'Semua Wilayah', value: 'all' },
                  ...wilayahList.map((w) => ({
                    label: w.replace('Wilayah ', ''),
                    value: w,
                  })),
                ]}
              />
            )}

            <ChipGroup
              selected={statusFilter}
              onSelect={setStatusFilter}
              options={[
                { label: 'Semua Status', value: 'all' },
                { label: 'Di Pos', value: 'diterima_petugas' },
                { label: 'Di Asrama', value: 'diterima_pengurus' },
                { label: 'Selesai', value: 'telah_diantarkan' },
                { label: 'Disita', value: 'disita' },
                { label: 'RTS', value: 'dikembalikan' },
              ]}
            />

            <ChipGroup
              selected={typeFilter}
              onSelect={setTypeFilter}
              options={[
                { label: 'Semua Tipe', value: 'all' },
                { label: 'Reguler', value: 'regular' },
                { label: 'Jastip 24 Jam', value: 'jastip' },
              ]}
            />
          </View>
        }
        renderItem={({ item }) => (
          <View>
            <PackageCard
              pkg={item}
              onSelect={setDetailPkg}
              onPrint={onOpenLabelPrint}
            />
            {currentUser?.role === 'admin' && (
              <Pressable
                onPress={() => handleDeletePackage(item)}
                style={[styles.adminDeleteRow, { borderColor: colors.border }]}
              >
                <Trash2 size={13} color={colors.danger} />
                <Text style={[styles.adminDeleteText, { color: colors.danger }]}>
                  Hapus Paket (Admin)
                </Text>
              </Pressable>
            )}
          </View>
        )}
        ListEmptyComponent={
          <View style={[styles.emptyBox, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <FileSpreadsheet size={32} color={colors.textMuted} />
            <Text style={[styles.emptyTitle, { color: colors.text }]}>Tidak Ada Data Paket</Text>
            <Text style={[styles.emptySub, { color: colors.textMuted }]}>
              Ubah filter status, wilayah, atau kata kunci pencarian.
            </Text>
          </View>
        }
      />

      <PackageDetailModal
        pkg={detailPkg}
        isOpen={!!detailPkg}
        onClose={() => setDetailPkg(null)}
        onPrint={onOpenLabelPrint}
        onValidate={() => onNavigateTab('validation')}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  listContent: { padding: SPACING.lg, paddingBottom: 32 },
  headerWrap: { gap: 10, marginBottom: 14 },
  titleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontSize: 16, fontWeight: '900' },
  sub: { fontSize: 11, marginTop: 2 },
  countBadge: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: RADIUS.full },
  countText: { fontSize: 11, fontWeight: '800' },
  adminDeleteRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
    marginTop: -8,
    marginBottom: 12,
  },
  adminDeleteText: { fontSize: 11, fontWeight: '700' },
  emptyBox: {
    padding: 28,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    alignItems: 'center',
    gap: 6,
  },
  emptyTitle: { fontSize: 14, fontWeight: '800' },
  emptySub: { fontSize: 12, textAlign: 'center' },
});
