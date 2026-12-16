import React, { useCallback, useEffect, useState } from 'react';
import {
  FlatList,
  Image,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Camera, ImageIcon, RotateCcw, Search } from 'lucide-react-native';
import { packagesApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import { useDebounce } from '../hooks/useDebounce';
import { DAFTAR_KURIR_REGULER } from '../constants/config';
import { PackageItem } from '../types';
import {
  AppInput,
  PrimaryButton,
  SectionLabel,
  SelectField,
} from '../components/ui/FormFields';
import { PackageCard } from '../components/ui/PackageCard';
import { BottomSheet } from '../components/ui/BottomSheet';
import { pickImageFromCamera, pickImageFromLibrary } from '../utils/imageUtils';
import { RADIUS, SPACING } from '../constants/theme';

export const RtsScreen: React.FC = () => {
  const { currentUser, refreshCounts } = useAuth();
  const { colors } = useTheme();
  const { showToast } = useToast();

  const [packages, setPackages] = useState<PackageItem[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const debouncedSearch = useDebounce(searchQuery, 350);
  const [loading, setLoading] = useState(false);

  // Process Sheet
  const [selectedPkg, setSelectedPkg] = useState<PackageItem | null>(null);
  const [returnCourier, setReturnCourier] = useState('J&T Express');
  const [returnTrackingNumber, setReturnTrackingNumber] = useState('');
  const [notes, setNotes] = useState('');
  const [proofDataUrl, setProofDataUrl] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const fetchRts = useCallback(async () => {
    await Promise.resolve();
    setLoading(true);
    try {
      const all = await packagesApi.getAll({
        search: debouncedSearch.trim() || undefined,
      });
      setPackages(
        all.filter((p) => p.status === 'kadaluarsa' || p.status === 'paket_anonim')
      );
    } catch {
      showToast('Gagal memuat daftar RTS', 'error');
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, showToast]);

  useEffect(() => {
    const t = setTimeout(() => {
      void fetchRts();
    }, 0);
    return () => clearTimeout(t);
  }, [fetchRts]);

  const openProcessSheet = (pkg: PackageItem) => {
    setSelectedPkg(pkg);
    setReturnCourier(pkg.courier || 'J&T Express');
    setReturnTrackingNumber(`RTS-${pkg.trackingNumber}-${Math.floor(100 + Math.random() * 900)}`);
    setNotes('');
    setProofDataUrl(null);
  };

  const handlePhoto = async (source: 'camera' | 'gallery') => {
    try {
      const res =
        source === 'camera'
          ? await pickImageFromCamera({ maxWidth: 1200, quality: 0.75 })
          : await pickImageFromLibrary({ maxWidth: 1200, quality: 0.75 });
      if (res) {
        setProofDataUrl(res.dataUrl);
        showToast(`Foto bukti RTS siap (${res.sizeKB} KB)`, 'success');
      }
    } catch (err: any) {
      showToast(err?.message || 'Gagal mengambil foto', 'error');
    }
  };

  const handleSubmitRts = async () => {
    if (!selectedPkg) return;
    if (!returnTrackingNumber.trim()) {
      showToast('Nomor resi retur wajib diisi', 'error');
      return;
    }

    setSubmitting(true);
    try {
      if (proofDataUrl) {
        await packagesApi.uploadProof(selectedPkg.id, proofDataUrl);
      }
      await packagesApi.update(selectedPkg.id, {
        status: 'dikembalikan',
        returnCourier,
        returnTrackingNumber: returnTrackingNumber.trim(),
        notes: notes.trim() || 'Paket dikembalikan ke kurir ekspedisi asal (RTS)',
        operator: currentUser?.name,
      });
      showToast(`Paket ${selectedPkg.trackingNumber} berhasil diproses RTS`, 'success');
      setSelectedPkg(null);
      fetchRts();
      refreshCounts();
    } catch (err: any) {
      showToast(err?.response?.data?.message || 'Gagal memproses RTS', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <FlatList
        data={packages}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={fetchRts} />}
        ListHeaderComponent={
          <View style={styles.headerWrap}>
            <View style={styles.titleRow}>
              <View style={styles.titleBlock}>
                <Text style={[styles.title, { color: colors.text }]}>Protokol RTS</Text>
                <Text style={[styles.sub, { color: colors.textSecondary }]}>
                  Pengembalian paket kadaluarsa & anonim ke kurir ekspedisi
                </Text>
              </View>
              <View style={[styles.countBadge, { backgroundColor: colors.orangeSoft }]}>
                <Text style={[styles.countText, { color: colors.orange }]}>
                  {packages.length} Antrean
                </Text>
              </View>
            </View>

            <AppInput
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="Cari resi atau penerima..."
              rightElement={<Search size={17} color={colors.textMuted} />}
            />
          </View>
        }
        renderItem={({ item }) => (
          <PackageCard
            pkg={item}
            actionLabel="Proses RTS"
            actionVariant="warning"
            onAction={openProcessSheet}
            onSelect={openProcessSheet}
          />
        )}
        ListEmptyComponent={
          <View style={[styles.emptyBox, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <RotateCcw size={28} color={colors.textSecondary} />
            <Text style={[styles.emptyTitle, { color: colors.text }]}>Tidak Ada Antrean RTS</Text>
            <Text style={[styles.emptySub, { color: colors.textSecondary }]}>
              Belum ada paket kadaluarsa atau anonim yang perlu dikembalikan.
            </Text>
          </View>
        }
      />

      <BottomSheet
        isOpen={!!selectedPkg}
        onClose={() => setSelectedPkg(null)}
        title="Proses Pengembalian (RTS)"
        subtitle={selectedPkg ? `${selectedPkg.trackingNumber} • ${selectedPkg.recipientName}` : undefined}
      >
        {selectedPkg && (
          <View style={styles.sheetWrap}>
            <SelectField
              label="Ekspedisi Retur"
              selected={returnCourier}
              onSelect={setReturnCourier}
              options={DAFTAR_KURIR_REGULER.map((c) => ({ label: c, value: c }))}
            />

            <AppInput
              label="Nomor Resi Retur (RTS)"
              required
              value={returnTrackingNumber}
              onChangeText={setReturnTrackingNumber}
              autoCapitalize="characters"
            />

            <AppInput
              label="Catatan Pengembalian"
              value={notes}
              onChangeText={setNotes}
              placeholder="Alasan / nama kurir penjemput..."
            />

            <SectionLabel label="Foto Bukti Serah Terima RTS" />
            <View style={styles.photoRow}>
              <Pressable
                onPress={() => handlePhoto('camera')}
                style={[styles.photoBtn, { backgroundColor: colors.surfaceSecondary, borderColor: colors.border }]}
              >
                <Camera size={16} color={colors.primary} />
                <Text style={[styles.photoBtnText, { color: colors.text }]}>Kamera</Text>
              </Pressable>
              <Pressable
                onPress={() => handlePhoto('gallery')}
                style={[styles.photoBtn, { backgroundColor: colors.surfaceSecondary, borderColor: colors.border }]}
              >
                <ImageIcon size={16} color={colors.primary} />
                <Text style={[styles.photoBtnText, { color: colors.text }]}>Galeri</Text>
              </Pressable>
            </View>

            {proofDataUrl && (
              <Image source={{ uri: proofDataUrl }} style={styles.previewImg} resizeMode="cover" />
            )}

            <PrimaryButton
              title="Konfirmasi Paket Dikembalikan"
              onPress={handleSubmitRts}
              loading={submitting}
              color={colors.orange}
            />
          </View>
        )}
      </BottomSheet>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  listContent: { padding: SPACING.lg, paddingBottom: 32 },
  headerWrap: { gap: 10, marginBottom: 14 },
  titleRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 14 },
  titleBlock: { flex: 1, gap: 3 },
  title: { fontSize: 16, fontWeight: '900' },
  sub: { fontSize: 12, lineHeight: 17 },
  countBadge: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: RADIUS.full, flexShrink: 0 },
  countText: { fontSize: 11, fontWeight: '800' },
  emptyBox: {
    paddingVertical: 20,
    paddingHorizontal: 18,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    alignItems: 'center',
    gap: 6,
  },
  emptyTitle: { fontSize: 14, fontWeight: '800' },
  emptySub: { fontSize: 12, textAlign: 'center' },
  sheetWrap: { gap: 12 },
  photoRow: { flexDirection: 'row', gap: 10 },
  photoBtn: {
    flex: 1,
    minHeight: 46,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  photoBtnText: { fontSize: 12, fontWeight: '700' },
  previewImg: { width: '100%', height: 160, borderRadius: RADIUS.md },
});
