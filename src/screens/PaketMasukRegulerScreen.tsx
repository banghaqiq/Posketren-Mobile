import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Camera, CheckCircle2, PackagePlus, Printer } from 'lucide-react-native';
import { packagesApi, studentsApi, wilayahApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import { DAFTAR_KURIR_REGULER } from '../constants/config';
import { PackageItem, Student, WilayahItem } from '../types';
import {
  AppInput,
  ChipGroup,
  KeyboardScreen,
  PrimaryButton,
  SectionLabel,
  SegmentedControl,
  SelectField,
} from '../components/ui/FormFields';
import { CameraScannerModal } from '../components/modal/CameraScannerModal';
import { detectCourierFromTracking } from '../utils/barcodeParser';
import { formatTitleCase, formatWilayahName } from '../utils/pengasuh';
import { RADIUS } from '../constants/theme';

interface PaketMasukRegulerScreenProps {
  onOpenLabelPrint: (pkg: PackageItem) => void;
}

type RecipientType = 'santri' | 'anonim' | 'pengasuh' | 'instansi';

export const PaketMasukRegulerScreen: React.FC<PaketMasukRegulerScreenProps> = ({
  onOpenLabelPrint,
}) => {
  const { currentUser, refreshCounts } = useAuth();
  const { colors } = useTheme();
  const { showToast } = useToast();

  const [recipientType, setRecipientType] = useState<RecipientType>('santri');
  const [trackingNumber, setTrackingNumber] = useState('');
  const [courier, setCourier] = useState('J&T Express');
  const [studentQuery, setStudentQuery] = useState('');
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [manualName, setManualName] = useState('');
  const [asrama, setAsrama] = useState<'Putra' | 'Putri'>('Putra');
  const [wilayah, setWilayah] = useState('');
  const [daerah, setDaerah] = useState('');
  const [rackLocation, setRackLocation] = useState('Pos Paket');
  const [kondisi, setKondisi] = useState<'baik' | 'rusak'>('baik');
  const [notes, setNotes] = useState('');

  const [students, setStudents] = useState<Student[]>([]);
  const [daftarWilayah, setDaftarWilayah] = useState<WilayahItem[]>([]);
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [createdPackage, setCreatedPackage] = useState<PackageItem | null>(null);

  useEffect(() => {
    studentsApi.getAll().then(setStudents).catch(() => {});
    wilayahApi.getAll().then(setDaftarWilayah).catch(() => {});
  }, []);

  const filteredStudents = useMemo(() => {
    const q = studentQuery.trim().toLowerCase();
    if (!q || selectedStudent?.nama_lengkap === studentQuery) return [];
    return students
      .filter((s) => {
        const matchesQuery =
          s.nama_lengkap.toLowerCase().includes(q) || s.niup.toLowerCase().includes(q);
        if (!matchesQuery) return false;
        if (wilayah && s.wilayah !== wilayah) return false;
        const isFemale = s.jenis_kelamin?.toLowerCase().includes('perempuan');
        if (asrama === 'Putri' && !isFemale) return false;
        if (asrama === 'Putra' && isFemale) return false;
        return true;
      })
      .slice(0, 6);
  }, [studentQuery, students, selectedStudent, wilayah, asrama]);

  const daerahOptions = useMemo(() => {
    const found = daftarWilayah.find((w) => w.value === wilayah);
    return found?.daerah || [];
  }, [daftarWilayah, wilayah]);

  const handleSelectStudent = (s: Student) => {
    setSelectedStudent(s);
    setStudentQuery(formatTitleCase(s.nama_lengkap));
    setAsrama(s.jenis_kelamin?.toLowerCase().includes('perempuan') ? 'Putri' : 'Putra');
    setWilayah(s.wilayah || '');
    setDaerah(s.daerah || '');
  };

  const handleScanSuccess = (code: string) => {
    setTrackingNumber(code);
    const detected = detectCourierFromTracking(code, courier);
    setCourier(detected);
    showToast(`Resi terbaca: ${code} (${detected})`, 'success');
  };

  const handleSubmit = async () => {
    if (!trackingNumber.trim()) {
      showToast('Nomor resi kurir wajib diisi atau dipindai', 'error');
      return;
    }

    if (recipientType === 'santri' && !studentQuery.trim()) {
      showToast('Nama santri penerima wajib diisi', 'error');
      return;
    }

    if (recipientType !== 'santri' && !manualName.trim()) {
      showToast('Nama penerima wajib diisi', 'error');
      return;
    }

    let recipientId = 'MANUAL';
    let recipientName = studentQuery.trim();
    let status = 'diterima_petugas';
    let pkgWilayah = wilayah.trim() || 'Pos Paket Pusat';
    let pkgDaerah = daerah.trim() || 'Pos Paket Pusat';

    if (recipientType === 'anonim') {
      recipientId = 'ANONIM';
      recipientName = manualName.trim();
      status = 'paket_anonim';
      pkgWilayah = 'Pos Paket (Anonim)';
      pkgDaerah = 'Pos Paket Pusat';
    } else if (recipientType === 'pengasuh') {
      recipientId = 'PENGASUH';
      recipientName = `[Keluarga Pengasuh] ${manualName.trim()}`;
      pkgWilayah = 'Kediaman Pengasuh / Dzurriyah';
      pkgDaerah = 'Dalem Kasepuhan';
    } else if (recipientType === 'instansi') {
      recipientId = 'INSTANSI';
      recipientName = manualName.trim();
      pkgWilayah = 'Pos Paket Pusat';
      pkgDaerah = 'Pos Paket Pusat';
    } else {
      recipientId = selectedStudent?.niup || 'MANUAL';
    }

    setSubmitting(true);
    try {
      const res = await packagesApi.create({
        trackingNumber: trackingNumber.trim(),
        courier,
        recipientId,
        recipientName,
        asrama: recipientType === 'anonim' || recipientType === 'pengasuh' ? null : asrama,
        wilayah: pkgWilayah,
        daerah: pkgDaerah,
        type: 'regular',
        status,
        dateReceived: new Date().toISOString().slice(0, 10),
        kondisi,
        rackLocation: rackLocation.trim() || 'Pos Paket',
        notes: notes.trim() || undefined,
        isExternalRecipient: recipientType === 'instansi',
        manualRecipientName: recipientType === 'instansi' ? manualName.trim() : undefined,
        operator: currentUser?.name || 'Petugas Pos',
      });

      setCreatedPackage(res);
      showToast(`Paket ${res.id} berhasil disimpan!`, 'success');
      refreshCounts();

      // Reset inputs
      setTrackingNumber('');
      setStudentQuery('');
      setManualName('');
      setSelectedStudent(null);
      setWilayah('');
      setDaerah('');
      setNotes('');
      setRecipientType('santri');
    } catch (err: any) {
      showToast(err?.response?.data?.message || 'Gagal menyimpan paket reguler', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <KeyboardScreen>
      {/* Header Banner */}
      <View style={[styles.headerCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <View style={styles.headerText}>
          <Text style={[styles.title, { color: colors.text }]}>Paket Reguler Masuk</Text>
          <Text style={[styles.sub, { color: colors.textMuted }]}>
            Penerimaan paket kurir ekspedisi & cetak stiker resi QR
          </Text>
        </View>
        <Pressable
          onPress={() => setIsScannerOpen(true)}
          style={[styles.scanBtn, { backgroundColor: colors.primary }]}
        >
          <Camera size={16} color="#ffffff" />
          <Text style={styles.scanBtnText}>Scan</Text>
        </Pressable>
      </View>

      {createdPackage && (
        <View style={[styles.successBox, { backgroundColor: colors.successSoft, borderColor: colors.success }]}>
          <View style={styles.successInfo}>
            <CheckCircle2 size={18} color={colors.success} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.successTitle, { color: colors.success }]}>
                Tersimpan: {createdPackage.id}
              </Text>
              <Text style={[styles.successSub, { color: colors.textSecondary }]}>
                {createdPackage.recipientName} • {createdPackage.trackingNumber}
              </Text>
            </View>
          </View>
          <Pressable
            onPress={() => onOpenLabelPrint(createdPackage)}
            style={[styles.printChip, { backgroundColor: colors.primary }]}
          >
            <Printer size={14} color="#ffffff" />
            <Text style={styles.printChipText}>Cetak</Text>
          </Pressable>
        </View>
      )}

      {/* Recipient Type */}
      <View style={styles.block}>
        <SectionLabel label="Kategori Penerima" />
        <ChipGroup
          wrap
          variant="soft"
          selected={recipientType}
          onSelect={(v) => setRecipientType(v as RecipientType)}
          options={[
            { label: 'Santri', value: 'santri' },
            { label: 'Keluarga Pengasuh', value: 'pengasuh' },
            { label: 'Anonim', value: 'anonim' },
            { label: 'Instansi / Umum', value: 'instansi' },
          ]}
        />
      </View>

      {/* Tracking Number */}
      <AppInput
        label="Nomor Resi Kurir"
        required
        value={trackingNumber}
        onChangeText={setTrackingNumber}
        placeholder="Scan atau ketik nomor resi..."
        autoCapitalize="characters"
        rightElement={
          <Pressable
            onPress={() => setIsScannerOpen(true)}
            style={styles.inlineIcon}
            accessibilityLabel="Scan Resi"
          >
            <Camera size={18} color={colors.primary} />
          </Pressable>
        }
      />

      {/* Courier */}
      <SelectField
        label="Ekspedisi / Kurir"
        selected={courier}
        onSelect={setCourier}
        options={DAFTAR_KURIR_REGULER.map((c) => ({ label: c, value: c }))}
      />

      {/* Santri Search OR Manual Name */}
      {recipientType === 'santri' ? (
        <View style={styles.block}>
          <SectionLabel label="Asrama" />
          <SegmentedControl
            selected={asrama}
            onSelect={(v) => {
              setAsrama(v as 'Putra' | 'Putri');
              setSelectedStudent(null);
            }}
            options={[
              { label: 'Putra', value: 'Putra' },
              { label: 'Putri', value: 'Putri' },
            ]}
          />

          <SelectField
            label="Wilayah"
            placeholder="Semua Wilayah (Opsional)"
            selected={wilayah}
            onSelect={(v) => {
              setWilayah(v);
              setDaerah('');
              setSelectedStudent(null);
            }}
            options={[
              { label: 'Semua Wilayah', value: '' },
              ...daftarWilayah.map((w) => ({
                label: formatWilayahName(w.label),
                value: w.value,
              })),
            ]}
          />

          {daerahOptions.length > 0 && (
            <SelectField
              label="Daerah / Kamar"
              placeholder="Pilih daerah / kamar..."
              selected={daerah}
              onSelect={setDaerah}
              options={daerahOptions.map((d) => ({ label: d, value: d }))}
            />
          )}

          <AppInput
            label="Cari Nama Santri / NIUP"
            required
            value={studentQuery}
            onChangeText={(txt) => {
              setStudentQuery(txt);
              if (selectedStudent && txt !== selectedStudent.nama_lengkap) {
                setSelectedStudent(null);
              }
            }}
            placeholder="Ketik nama santri atau NIUP..."
          />
          {filteredStudents.length > 0 && (
            <View style={[styles.suggestBox, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              {filteredStudents.map((s) => (
                <Pressable
                  key={s.niup}
                  onPress={() => handleSelectStudent(s)}
                  style={[styles.suggestRow, { borderBottomColor: colors.border }]}
                >
                  <Text style={[styles.suggestName, { color: colors.text }]}>
                    {formatTitleCase(s.nama_lengkap)}
                  </Text>
                  <Text style={[styles.suggestMeta, { color: colors.textMuted }]}>
                    NIUP {s.niup} • {formatWilayahName(s.wilayah)} ({s.daerah})
                  </Text>
                </Pressable>
              ))}
            </View>
          )}
        </View>
      ) : (
        <AppInput
          label={
            recipientType === 'pengasuh'
              ? 'Nama Keluarga Pengasuh'
              : recipientType === 'anonim'
                ? 'Keterangan / Nama Tertera di Paket'
                : 'Nama Instansi / Penerima Luar'
          }
          required
          value={manualName}
          onChangeText={setManualName}
          placeholder="Masukkan nama penerima..."
        />
      )}

      {/* Kondisi & Rak */}
      <View style={styles.block}>
        <SectionLabel label="Kondisi Fisik Paket" />
        <ChipGroup
          wrap
          variant="soft"
          selected={kondisi}
          onSelect={(v) => setKondisi(v as 'baik' | 'rusak')}
          options={[
            { label: 'Baik / Utuh', value: 'baik' },
            { label: 'Rusak / Penyok', value: 'rusak' },
          ]}
        />
      </View>

      <AppInput
        label="Lokasi Rak"
        value={rackLocation}
        onChangeText={setRackLocation}
        placeholder="Pos Paket / Rak A-01"
      />

      <AppInput
        label="Catatan Tambahan"
        value={notes}
        onChangeText={setNotes}
        placeholder="Opsional (mis. barang pecah belah)"
        multiline
      />

      <PrimaryButton
        title="Simpan Paket Reguler"
        onPress={handleSubmit}
        loading={submitting}
        icon={<PackagePlus size={18} color="#ffffff" />}
      />

      <CameraScannerModal
        isOpen={isScannerOpen}
        onClose={() => setIsScannerOpen(false)}
        onScanSuccess={handleScanSuccess}
      />
    </KeyboardScreen>
  );
};

const styles = StyleSheet.create({
  headerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    gap: 12,
  },
  headerText: { flex: 1 },
  title: { fontSize: 16, fontWeight: '900' },
  sub: { fontSize: 11, marginTop: 2 },
  scanBtn: {
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: RADIUS.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  scanBtnText: { color: '#ffffff', fontSize: 12, fontWeight: '800' },
  successBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    gap: 10,
  },
  successInfo: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
  successTitle: { fontSize: 12, fontWeight: '800' },
  successSub: { fontSize: 11, marginTop: 1 },
  printChip: {
    minHeight: 40,
    paddingHorizontal: 12,
    borderRadius: RADIUS.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  printChipText: { color: '#ffffff', fontSize: 11, fontWeight: '800' },
  block: { gap: 8 },
  inlineIcon: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  suggestBox: { borderRadius: RADIUS.md, borderWidth: 1, overflow: 'hidden' },
  suggestRow: { padding: 12, borderBottomWidth: 1, gap: 2 },
  suggestName: { fontSize: 13, fontWeight: '700' },
  suggestMeta: { fontSize: 11 },
});
