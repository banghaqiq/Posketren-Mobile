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
import {
  Camera,
  CheckCircle2,
  ImageIcon,
  Plus,
  RotateCcw,
  Search,
  ShieldAlert,
} from 'lucide-react-native';
import { packagesApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import { useDebounce } from '../hooks/useDebounce';
import { ALASAN_SITAAN } from '../constants/config';
import { PackageItem } from '../types';
import {
  AppInput,
  PrimaryButton,
  SectionLabel,
  SelectField,
} from '../components/ui/FormFields';
import { PackageCard } from '../components/ui/PackageCard';
import { BottomSheet } from '../components/ui/BottomSheet';
import { CameraScannerModal } from '../components/modal/CameraScannerModal';
import { pickImageFromCamera, pickImageFromLibrary } from '../utils/imageUtils';
import { RADIUS, SPACING } from '../constants/theme';

export const ConfiscatedScreen: React.FC = () => {
  const { currentUser, refreshCounts } = useAuth();
  const { colors } = useTheme();
  const { showToast } = useToast();

  const [list, setList] = useState<PackageItem[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const debouncedSearch = useDebounce(searchQuery, 350);
  const [reasonFilter, setReasonFilter] = useState('all');
  const [loading, setLoading] = useState(false);

  // Add Confiscation Sheet
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [targetCode, setTargetCode] = useState('');
  const [targetPkg, setTargetPkg] = useState<PackageItem | null>(null);
  const [confiscatedReason, setConfiscatedReason] = useState(ALASAN_SITAAN[0]);
  const [confiscatedNotes, setConfiscatedNotes] = useState('');
  const [evidenceDataUrl, setEvidenceDataUrl] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Action Sheet (Release / RTS)
  const [selectedPkg, setSelectedPkg] = useState<PackageItem | null>(null);
  const [releaseNotes, setReleaseNotes] = useState('');
  const [updatingAction, setUpdatingAction] = useState(false);

  const fetchConfiscated = useCallback(async () => {
    await Promise.resolve();
    setLoading(true);
    try {
      const data = await packagesApi.getAll({
        search: debouncedSearch.trim() || undefined,
        status: 'disita',
      });
      setList(data);
    } catch {
      showToast('Gagal memuat daftar barang sitaan', 'error');
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, showToast]);

  useEffect(() => {
    const t = setTimeout(() => {
      void fetchConfiscated();
    }, 0);
    return () => clearTimeout(t);
  }, [fetchConfiscated]);

  const filteredList =
    reasonFilter === 'all'
      ? list
      : list.filter((p) => p.confiscatedReason === reasonFilter);

  const lookupPackage = async (code: string) => {
    const clean = code.trim();
    if (!clean) return;
    try {
      const pkg = await packagesApi.getByTrackingNumber(clean);
      setTargetPkg(pkg);
      showToast(`Paket ditemukan: ${pkg.recipientName}`, 'success');
    } catch {
      setTargetPkg(null);
      showToast('Paket tidak ditemukan di database', 'error');
    }
  };

  const handlePhoto = async (source: 'camera' | 'gallery') => {
    try {
      const res =
        source === 'camera'
          ? await pickImageFromCamera({ maxWidth: 1200, quality: 0.75 })
          : await pickImageFromLibrary({ maxWidth: 1200, quality: 0.75 });
      if (res) {
        setEvidenceDataUrl(res.dataUrl);
        showToast(`Foto bukti sitaan siap (${res.sizeKB} KB)`, 'success');
      }
    } catch (err: any) {
      showToast(err?.message || 'Gagal mengambil foto', 'error');
    }
  };

  const handleSaveConfiscation = async () => {
    if (!targetPkg) {
      showToast('Cari atau pindai paket terlebih dahulu', 'error');
      return;
    }

    setSubmitting(true);
    try {
      if (evidenceDataUrl) {
        await packagesApi.uploadProof(targetPkg.id, evidenceDataUrl);
      }

      // Use exact camelCase UpdatePackageDto fields
      await packagesApi.update(targetPkg.id, {
        status: 'disita',
        confiscatedReason,
        confiscatedNotes: confiscatedNotes.trim() || undefined,
        confiscatedBy: currentUser?.name || 'Biro Keamanan',
        confiscatedDate: new Date().toISOString().slice(0, 10),
        confiscatedEvidenceUrl: evidenceDataUrl ? 'proof_uploaded' : undefined,
      });

      showToast(`Paket ${targetPkg.trackingNumber} tercatat disita`, 'success');
      setIsAddOpen(false);
      setTargetPkg(null);
      setTargetCode('');
      setConfiscatedNotes('');
      setEvidenceDataUrl(null);
      fetchConfiscated();
      refreshCounts();
    } catch (err: any) {
      showToast(err?.response?.data?.message || 'Gagal mencatat penyitaan', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleFollowUp = async (newStatus: 'dilepaskan' | 'dikembalikan') => {
    if (!selectedPkg) return;
    setUpdatingAction(true);
    try {
      await packagesApi.update(selectedPkg.id, {
        status: newStatus,
        notes: releaseNotes.trim() || undefined,
        operator: currentUser?.name,
      });
      showToast(
        newStatus === 'dilepaskan'
          ? `Paket ${selectedPkg.trackingNumber} dilepaskan`
          : `Paket ${selectedPkg.trackingNumber} dialihkan ke RTS`,
        'success'
      );
      setSelectedPkg(null);
      setReleaseNotes('');
      fetchConfiscated();
      refreshCounts();
    } catch (err: any) {
      showToast(err?.response?.data?.message || 'Gagal memperbarui status sitaan', 'error');
    } finally {
      setUpdatingAction(false);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <FlatList
        data={filteredList}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={fetchConfiscated} />}
        ListHeaderComponent={
          <View style={styles.headerWrap}>
            <View style={styles.topRow}>
              <View style={styles.titleBlock}>
                <Text style={[styles.title, { color: colors.text }]}>Log Penyitaan</Text>
                <Text style={[styles.sub, { color: colors.textSecondary }]}>
                  Barang terlarang & tindak lanjut
                </Text>
              </View>
              <Pressable
                onPress={() => setIsAddOpen(true)}
                style={[styles.addBtn, { backgroundColor: colors.danger }]}
              >
                <Plus size={16} color="#ffffff" />
                <Text style={styles.addBtnText}>Catat Sita</Text>
              </Pressable>
            </View>

            <AppInput
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="Cari resi atau nama santri..."
              rightElement={<Search size={17} color={colors.textMuted} />}
            />

            <SelectField
              pill
              placeholder="Semua Alasan"
              selected={reasonFilter}
              onSelect={setReasonFilter}
              options={[
                { label: 'Semua Alasan', value: 'all' },
                ...ALASAN_SITAAN.map((r) => ({ label: r, value: r })),
              ]}
            />
          </View>
        }
        renderItem={({ item }) => (
          <PackageCard
            pkg={item}
            actionLabel="Tindak Lanjut"
            actionVariant="danger"
            onAction={(p) => {
              setSelectedPkg(p);
              setReleaseNotes('');
            }}
            onSelect={(p) => {
              setSelectedPkg(p);
              setReleaseNotes('');
            }}
          />
        )}
        ListEmptyComponent={
          <View style={[styles.emptyBox, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <ShieldAlert size={32} color={colors.textMuted} />
            <Text style={[styles.emptyTitle, { color: colors.text }]}>Tidak Ada Barang Sitaan</Text>
            <Text style={[styles.emptySub, { color: colors.textMuted }]}>
              Belum ada paket berstatus disita pada filter saat ini.
            </Text>
          </View>
        }
      />

      {/* Add Confiscation Sheet */}
      <BottomSheet
        isOpen={isAddOpen}
        onClose={() => setIsAddOpen(false)}
        title="Catat Penyitaan Paket"
        subtitle="Dokumentasi barang terlarang Biro Keamanan"
      >
        <View style={styles.sheetWrap}>
          <AppInput
            label="Nomor Resi / ID Paket"
            required
            value={targetCode}
            onChangeText={setTargetCode}
            placeholder="Scan atau ketik resi..."
            rightElement={
              <View style={styles.inlineBtns}>
                <Pressable onPress={() => setIsScannerOpen(true)} style={styles.inlineIcon}>
                  <Camera size={18} color={colors.primary} />
                </Pressable>
                <Pressable onPress={() => lookupPackage(targetCode)} style={styles.inlineIcon}>
                  <Search size={18} color={colors.success} />
                </Pressable>
              </View>
            }
          />

          {targetPkg && (
            <View style={[styles.foundBox, { backgroundColor: colors.primarySoft, borderColor: colors.primary }]}>
              <Text style={[styles.foundName, { color: colors.primary }]}>
                {targetPkg.recipientName} ({targetPkg.trackingNumber})
              </Text>
              <Text style={[styles.foundMeta, { color: colors.textSecondary }]}>
                {targetPkg.wilayah} • {targetPkg.daerah}
              </Text>
            </View>
          )}

          <SelectField
            label="Alasan Penyitaan"
            selected={confiscatedReason}
            onSelect={setConfiscatedReason}
            options={ALASAN_SITAAN.map((r) => ({ label: r, value: r }))}
          />

          <AppInput
            label="Berita Acara / Catatan"
            value={confiscatedNotes}
            onChangeText={setConfiscatedNotes}
            placeholder="Detail temuan barang..."
            multiline
          />

          <SectionLabel label="Foto Bukti Sitaan" />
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

          {evidenceDataUrl && (
            <Image source={{ uri: evidenceDataUrl }} style={styles.previewImg} resizeMode="cover" />
          )}

          <PrimaryButton
            title="Simpan Berita Acara Sitaan"
            onPress={handleSaveConfiscation}
            loading={submitting}
            color={colors.danger}
          />
        </View>
      </BottomSheet>

      {/* Follow Up Sheet */}
      <BottomSheet
        isOpen={!!selectedPkg}
        onClose={() => setSelectedPkg(null)}
        title="Tindak Lanjut Barang Sitaan"
        subtitle={selectedPkg ? `${selectedPkg.trackingNumber} • ${selectedPkg.recipientName}` : undefined}
      >
        {selectedPkg && (
          <View style={styles.sheetWrap}>
            <View style={[styles.foundBox, { backgroundColor: colors.dangerSoft, borderColor: colors.danger }]}>
              <Text style={[styles.foundName, { color: colors.danger }]}>
                Alasan: {selectedPkg.confiscatedReason || '-'}
              </Text>
              <Text style={[styles.foundMeta, { color: colors.textSecondary }]}>
                {selectedPkg.confiscatedNotes || 'Tidak ada catatan'}
              </Text>
            </View>

            <AppInput
              label="Catatan Tindak Lanjut"
              value={releaseNotes}
              onChangeText={setReleaseNotes}
              placeholder="Contoh: Diambil wali santri / dikembalikan ke ekspedisi"
            />

            <View style={styles.photoRow}>
              <View style={{ flex: 1 }}>
                <PrimaryButton
                  title="Lepaskan"
                  onPress={() => handleFollowUp('dilepaskan')}
                  loading={updatingAction}
                  color={colors.success}
                  icon={<CheckCircle2 size={16} color="#ffffff" />}
                />
              </View>
              <View style={{ flex: 1 }}>
                <PrimaryButton
                  title="Proses RTS"
                  onPress={() => handleFollowUp('dikembalikan')}
                  loading={updatingAction}
                  color={colors.orange}
                  icon={<RotateCcw size={16} color="#ffffff" />}
                />
              </View>
            </View>
          </View>
        )}
      </BottomSheet>

      <CameraScannerModal
        isOpen={isScannerOpen}
        onClose={() => setIsScannerOpen(false)}
        onScanSuccess={(code) => {
          setTargetCode(code);
          lookupPackage(code);
        }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  listContent: { padding: SPACING.lg, paddingBottom: 32 },
  headerWrap: { gap: 10, marginBottom: 14 },
  topRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  titleBlock: { flex: 1, gap: 2 },
  title: { fontSize: 16, fontWeight: '900' },
  sub: { fontSize: 12 },
  addBtn: {
    minHeight: 42,
    paddingHorizontal: 14,
    borderRadius: RADIUS.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 0,
  },
  addBtnText: { color: '#ffffff', fontSize: 12, fontWeight: '800' },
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
  inlineBtns: { flexDirection: 'row', gap: 4 },
  inlineIcon: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  foundBox: { padding: 12, borderRadius: RADIUS.md, borderWidth: 1, gap: 2 },
  foundName: { fontSize: 13, fontWeight: '800' },
  foundMeta: { fontSize: 11 },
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
