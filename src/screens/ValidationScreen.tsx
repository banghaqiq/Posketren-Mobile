import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Alert,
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
  Crown,
  ImageIcon,
  Layers,
  Search,
  Trash2,
} from 'lucide-react-native';
import { packagesApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import { useDebounce } from '../hooks/useDebounce';
import { PackageItem } from '../types';
import {
  AppInput,
  ChipGroup,
  PrimaryButton,
  SectionLabel,
  SegmentedControl,
} from '../components/ui/FormFields';
import { PackageCard } from '../components/ui/PackageCard';
import { BottomSheet } from '../components/ui/BottomSheet';
import { CameraScannerModal } from '../components/modal/CameraScannerModal';
import { pickImageFromCamera, pickImageFromLibrary } from '../utils/imageUtils';
import { formatTitleCase, isKeluargaPengasuh } from '../utils/pengasuh';
import { RADIUS, SPACING } from '../constants/theme';

interface ValidationScreenProps {
  onOpenLabelPrint: (pkg: PackageItem) => void;
}

export const ValidationScreen: React.FC<ValidationScreenProps> = ({ onOpenLabelPrint }) => {
  const { currentUser, refreshCounts } = useAuth();
  const { colors } = useTheme();
  const { showToast } = useToast();

  const [packages, setPackages] = useState<PackageItem[]>([]);
  const [statusFilter, setStatusFilter] = useState<'pending' | 'diterima_petugas' | 'diterima_pengurus'>('pending');
  const [searchQuery, setSearchQuery] = useState('');
  const debouncedSearch = useDebounce(searchQuery, 350);
  const [loading, setLoading] = useState(false);

  // Scanner & Mass Scan
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [isMassMode, setIsMassMode] = useState(false);
  const [scannedQueue, setScannedQueue] = useState<PackageItem[]>([]);
  const scannedIdsRef = useRef<Set<string>>(new Set());
  const [bulkSubmitting, setBulkSubmitting] = useState(false);

  // Active Handover Sheet
  const [selectedPkg, setSelectedPkg] = useState<PackageItem | null>(null);
  const [actionType, setActionType] = useState<'to_asrama' | 'to_santri'>('to_santri');
  const [kondisi, setKondisi] = useState<'baik' | 'rusak'>('baik');
  const [receiverName, setReceiverName] = useState('');
  const [notes, setNotes] = useState('');
  const [proofDataUrl, setProofDataUrl] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const fetchPackages = useCallback(async () => {
    await Promise.resolve();
    setLoading(true);
    try {
      const data = await packagesApi.getAll({
        search: debouncedSearch.trim() || undefined,
      });
      const pending = data.filter((p) => {
        if (
          p.status === 'telah_diantarkan' ||
          p.status === 'telah_diterima' ||
          p.status === 'disita' ||
          p.status === 'dikembalikan'
        ) {
          return false;
        }
        if (statusFilter === 'diterima_petugas') {
          return p.status === 'diterima_petugas' || p.status === 'paket_anonim';
        }
        if (statusFilter === 'diterima_pengurus') {
          return p.status === 'diterima_pengurus';
        }
        return true;
      });
      setPackages(pending);
    } catch {
      showToast('Gagal memuat antrean validasi', 'error');
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, statusFilter, showToast]);

  useEffect(() => {
    const t = setTimeout(() => {
      void fetchPackages();
    }, 0);
    return () => clearTimeout(t);
  }, [fetchPackages]);

  const openHandoverSheet = (pkg: PackageItem) => {
    setSelectedPkg(pkg);
    setReceiverName((pkg.recipientName || '').replace(/^\[Keluarga Pengasuh\]\s*/i, ''));
    setKondisi(pkg.kondisi || 'baik');
    setNotes('');
    setProofDataUrl(null);
    setActionType(
      pkg.status === 'diterima_petugas' || pkg.status === 'paket_anonim'
        ? 'to_asrama'
        : 'to_santri'
    );
  };

  const handleSingleScan = async (code: string) => {
    try {
      const pkg = await packagesApi.getByTrackingNumber(code);
      if (
        ['telah_diantarkan', 'telah_diterima', 'disita', 'dikembalikan'].includes(
          pkg.status
        )
      ) {
        showToast(`Paket ${pkg.trackingNumber} sudah berstatus selesai (${pkg.status})`, 'warning');
        return;
      }
      openHandoverSheet(pkg);
      showToast(`Ditemukan: ${pkg.trackingNumber}`, 'success');
    } catch {
      setSearchQuery(code);
      showToast(`Resi ${code} tidak ditemukan di antrean aktif`, 'warning');
    }
  };

  const handleMassScan = async (code: string) => {
    try {
      const pkg = await packagesApi.getByTrackingNumber(code);
      if (
        ['telah_diantarkan', 'telah_diterima', 'disita', 'dikembalikan'].includes(
          pkg.status
        )
      ) {
        showToast(`Resi ${code} sudah selesai diproses`, 'warning');
        return;
      }
      if (scannedIdsRef.current.has(pkg.id)) {
        showToast(`Paket ${pkg.trackingNumber} sudah masuk antrean`, 'warning');
        return;
      }
      scannedIdsRef.current.add(pkg.id);
      setScannedQueue((prev) => [...prev, pkg]);
      showToast(`Ditambahkan (${scannedIdsRef.current.size}): ${pkg.trackingNumber}`, 'success');
    } catch {
      showToast(`Resi ${code} tidak ditemukan`, 'error');
    }
  };

  const handleRemoveQueueItem = (id: string) => {
    scannedIdsRef.current.delete(id);
    setScannedQueue((prev) => prev.filter((p) => p.id !== id));
  };

  const handleExecuteMassValidation = () => {
    if (scannedQueue.length === 0) return;
    Alert.alert(
      'Konfirmasi Scan Massal',
      `Salurkan ${scannedQueue.length} paket ke Pengurus Asrama sekaligus?`,
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Proses Semua',
          onPress: async () => {
            setBulkSubmitting(true);
            let ok = 0;
            let fail = 0;
            for (const pkg of scannedQueue) {
              try {
                await packagesApi.update(pkg.id, { status: 'diterima_pengurus' });
                scannedIdsRef.current.delete(pkg.id);
                ok++;
              } catch {
                fail++;
              }
            }
            setScannedQueue([]);
            setBulkSubmitting(false);
            showToast(
              `Validasi massal: ${ok} berhasil${fail > 0 ? `, ${fail} gagal` : ''}`,
              fail > 0 ? 'warning' : 'success'
            );
            fetchPackages();
            refreshCounts();
          },
        },
      ]
    );
  };

  const handlePhoto = async (source: 'camera' | 'gallery') => {
    try {
      const res =
        source === 'camera'
          ? await pickImageFromCamera({ maxWidth: 1200, quality: 0.75 })
          : await pickImageFromLibrary({ maxWidth: 1200, quality: 0.75 });
      if (res) {
        setProofDataUrl(res.dataUrl);
        showToast(`Foto bukti siap (${res.sizeKB} KB)`, 'success');
      }
    } catch (err: any) {
      showToast(err?.message || 'Gagal mengambil foto', 'error');
    }
  };

  const handleSubmitValidation = async () => {
    if (!selectedPkg) return;
    const pengasuh = isKeluargaPengasuh(selectedPkg);

    if (actionType === 'to_santri' && pengasuh && !proofDataUrl) {
      showToast(
        'Wajib melampirkan foto bukti fisik serah terima untuk Keluarga Pengasuh!',
        'error'
      );
      return;
    }

    if (actionType === 'to_santri' && !receiverName.trim()) {
      showToast('Nama penerima paket wajib diisi', 'error');
      return;
    }

    setSubmitting(true);
    try {
      // Upload proof photo BEFORE status update so Backend Keluarga Pengasuh guard passes
      if (proofDataUrl) {
        await packagesApi.uploadProof(selectedPkg.id, proofDataUrl);
      }

      if (actionType === 'to_asrama') {
        await packagesApi.update(selectedPkg.id, {
          status: 'diterima_pengurus',
          notes: notes.trim() || undefined,
          operator: currentUser?.name,
        });
        showToast(`Paket ${selectedPkg.id} disalurkan ke Pengurus Asrama`, 'success');
        setPackages((prev) =>
          statusFilter === 'diterima_petugas'
            ? prev.filter((p) => p.id !== selectedPkg.id)
            : prev.map((p) =>
                p.id === selectedPkg.id ? { ...p, status: 'diterima_pengurus' } : p
              )
        );
      } else {
        const now = new Date();
        const timeFormatted = `${now.toLocaleDateString('id-ID')} ${now.toLocaleTimeString('id-ID', {
          hour: '2-digit',
          minute: '2-digit',
        })} WIB`;
        await packagesApi.update(selectedPkg.id, {
          status: 'telah_diantarkan',
          kondisi,
          receiverName: receiverName.trim(),
          receiverTime: timeFormatted,
          notes: notes.trim() || undefined,
          operator: currentUser?.name,
        });
        showToast(`Serah terima ${selectedPkg.id} selesai!`, 'success');
        setPackages((prev) => prev.filter((p) => p.id !== selectedPkg.id));
      }

      setSelectedPkg(null);
      setProofDataUrl(null);
      refreshCounts();
    } catch (err: any) {
      showToast(err?.response?.data?.message || 'Gagal memproses validasi', 'error');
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
        refreshControl={<RefreshControl refreshing={loading} onRefresh={fetchPackages} />}
        ListHeaderComponent={
          <View style={styles.headerWrap}>
            {/* Scan Actions */}
            <View style={styles.scanRow}>
              <Pressable
                onPress={() => {
                  setIsMassMode(false);
                  setIsScannerOpen(true);
                }}
                style={[styles.scanBtn, { backgroundColor: colors.primary }]}
              >
                <Camera size={17} color="#ffffff" />
                <Text style={styles.scanBtnText}>Scan Satuan</Text>
              </Pressable>

              <Pressable
                onPress={() => {
                  setIsMassMode(true);
                  setIsScannerOpen(true);
                }}
                style={[styles.scanBtn, { backgroundColor: colors.success }]}
              >
                <Layers size={17} color="#ffffff" />
                <Text style={styles.scanBtnText}>Scan Massal</Text>
              </Pressable>
            </View>

            {/* Mass Scan Queue */}
            {scannedQueue.length > 0 && (
              <View
                style={[
                  styles.queueBox,
                  { backgroundColor: colors.successSoft, borderColor: colors.success },
                ]}
              >
                <View style={styles.queueHdr}>
                  <Text style={[styles.queueTitle, { color: colors.success }]}>
                    Antrean Scan Massal ({scannedQueue.length} paket)
                  </Text>
                  <Pressable onPress={() => { setScannedQueue([]); scannedIdsRef.current.clear(); }}>
                    <Text style={[styles.clearText, { color: colors.danger }]}>Kosongkan</Text>
                  </Pressable>
                </View>
                {scannedQueue.map((item) => (
                  <View key={item.id} style={[styles.queueItem, { borderTopColor: colors.border }]}>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.queueName, { color: colors.text }]}>{item.recipientName}</Text>
                      <Text style={[styles.queueResi, { color: colors.textMuted }]}>
                        {item.trackingNumber} • {item.wilayah}
                      </Text>
                    </View>
                    <Pressable
                      onPress={() => handleRemoveQueueItem(item.id)}
                      style={styles.removeBtn}
                      accessibilityLabel="Hapus dari antrean"
                    >
                      <Trash2 size={15} color={colors.danger} />
                    </Pressable>
                  </View>
                ))}
                <PrimaryButton
                  title={`Salurkan ${scannedQueue.length} Paket ke Asrama`}
                  onPress={handleExecuteMassValidation}
                  loading={bulkSubmitting}
                  color={colors.success}
                />
              </View>
            )}

            {/* Search & Filter */}
            <AppInput
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="Cari resi atau nama santri..."
              rightElement={<Search size={17} color={colors.textMuted} />}
            />

            <ChipGroup
              wrap
              variant="soft"
              selected={statusFilter}
              onSelect={(v) => setStatusFilter(v as any)}
              options={[
                { label: `Semua Aktif (${packages.length})`, value: 'pending' },
                { label: 'Di Pos Paket', value: 'diterima_petugas' },
                { label: 'Di Asrama', value: 'diterima_pengurus' },
              ]}
            />
          </View>
        }
        renderItem={({ item }) => (
          <PackageCard
            pkg={item}
            actionLabel="Validasi"
            actionVariant="success"
            onAction={openHandoverSheet}
            onSelect={openHandoverSheet}
            onPrint={onOpenLabelPrint}
          />
        )}
        ListEmptyComponent={
          <View style={[styles.emptyBox, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <CheckCircle2 size={32} color={colors.textMuted} />
            <Text style={[styles.emptyTitle, { color: colors.text }]}>Tidak Ada Antrean Paket</Text>
            <Text style={[styles.emptySub, { color: colors.textMuted }]}>
              Semua paket aktif sudah diserahkan atau ubah filter pencarian.
            </Text>
          </View>
        }
      />

      {/* Handover Sheet */}
      <BottomSheet
        isOpen={!!selectedPkg}
        onClose={() => setSelectedPkg(null)}
        title="Validasi & Penyerahan Paket"
        subtitle={
          selectedPkg
            ? `${selectedPkg.trackingNumber} • ${formatTitleCase(selectedPkg.recipientName)}`
            : undefined
        }
      >
        {selectedPkg && (
          <View style={styles.sheetWrap}>
            {isKeluargaPengasuh(selectedPkg) && (
              <View style={[styles.crownAlert, { backgroundColor: colors.warningSoft, borderColor: colors.warning }]}>
                <Crown size={18} color={colors.warning} />
                <Text style={[styles.crownText, { color: colors.warning }]}>
                  Paket Keluarga Pengasuh (Dalem Kasepuhan): Foto bukti fisik WAJIB dilampirkan sebelum penyerahan selesai.
                </Text>
              </View>
            )}

            <SectionLabel label="Tahap Penyaluran" />
            <SegmentedControl
              selected={actionType}
              onSelect={(v) => setActionType(v as 'to_asrama' | 'to_santri')}
              options={[
                { label: 'Ke Pengurus Asrama', value: 'to_asrama' },
                { label: 'Ke Santri', value: 'to_santri' },
              ]}
            />

            {actionType === 'to_santri' && (
              <>
                <AppInput
                  label="Nama Pengambil / Penerima"
                  required
                  value={receiverName}
                  onChangeText={setReceiverName}
                />

                <SectionLabel label="Kondisi Paket Saat Diserahkan" />
                <ChipGroup
                  wrap
                  variant="soft"
                  selected={kondisi}
                  onSelect={(v) => setKondisi(v as 'baik' | 'rusak')}
                  options={[
                    { label: 'Baik / Utuh', value: 'baik' },
                    { label: 'Rusak', value: 'rusak' },
                  ]}
                />
              </>
            )}

            <AppInput
              label="Catatan (Opsional)"
              value={notes}
              onChangeText={setNotes}
              placeholder="Catatan tambahan penyerahan..."
            />

            <SectionLabel
              label="Foto Bukti Penyerahan"
              required={actionType === 'to_santri' && isKeluargaPengasuh(selectedPkg)}
            />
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
              <Image source={{ uri: proofDataUrl }} style={styles.proofPreview} resizeMode="cover" />
            )}

            <PrimaryButton
              title={
                actionType === 'to_asrama'
                  ? 'Konfirmasi Salur ke Asrama'
                  : 'Selesaikan Serah Terima Santri'
              }
              onPress={handleSubmitValidation}
              loading={submitting}
              color={colors.success}
            />
          </View>
        )}
      </BottomSheet>

      <CameraScannerModal
        isOpen={isScannerOpen}
        onClose={() => setIsScannerOpen(false)}
        continuous={isMassMode}
        title={isMassMode ? 'Scan Massal Antrean Paket' : 'Scan Resi Validasi'}
        onScanSuccess={isMassMode ? handleMassScan : handleSingleScan}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  listContent: { padding: SPACING.lg, paddingBottom: 32 },
  headerWrap: { gap: 12, marginBottom: 14 },
  scanRow: { flexDirection: 'row', gap: 10 },
  scanBtn: {
    flex: 1,
    minHeight: 48,
    borderRadius: RADIUS.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  scanBtnText: { color: '#ffffff', fontSize: 13, fontWeight: '800' },
  queueBox: {
    padding: 12,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    gap: 8,
  },
  queueHdr: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  queueTitle: { fontSize: 13, fontWeight: '800' },
  clearText: { fontSize: 12, fontWeight: '700' },
  queueItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 8,
    borderTopWidth: 1,
    gap: 8,
  },
  queueName: { fontSize: 12, fontWeight: '700' },
  queueResi: { fontSize: 11 },
  removeBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  emptyBox: {
    padding: 28,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    alignItems: 'center',
    gap: 6,
  },
  emptyTitle: { fontSize: 14, fontWeight: '800' },
  emptySub: { fontSize: 12, textAlign: 'center' },
  sheetWrap: { gap: 12 },
  crownAlert: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: RADIUS.md,
    borderWidth: 1,
  },
  crownText: { flex: 1, fontSize: 12, fontWeight: '700' },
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
  proofPreview: { width: '100%', height: 170, borderRadius: RADIUS.md },
});
