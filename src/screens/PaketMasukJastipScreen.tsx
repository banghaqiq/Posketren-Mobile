import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Camera, Clock, ImageIcon, Printer, UtensilsCrossed } from 'lucide-react-native';
import { packagesApi, studentsApi, wilayahApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import { DAFTAR_KURIR_JASTIP } from '../constants/config';
import { PackageItem, Student, WilayahItem } from '../types';
import {
  AppInput,
  ChipGroup,
  KeyboardScreen,
  PrimaryButton,
  SectionLabel,
  SelectField,
} from '../components/ui/FormFields';
import { PackageCard } from '../components/ui/PackageCard';
import { CameraScannerModal } from '../components/modal/CameraScannerModal';
import { pickImageFromCamera, pickImageFromLibrary } from '../utils/imageUtils';
import { formatTitleCase, formatWilayahName } from '../utils/pengasuh';
import { RADIUS } from '../constants/theme';

interface PaketMasukJastipScreenProps {
  onOpenLabelPrint: (pkg: PackageItem) => void;
}

const generateJastipRef = () => {
  const now = new Date();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `JSTP-${mm}${rand}`;
};

export const PaketMasukJastipScreen: React.FC<PaketMasukJastipScreenProps> = ({
  onOpenLabelPrint,
}) => {
  const { currentUser, refreshCounts } = useAuth();
  const { colors } = useTheme();
  const { showToast } = useToast();

  const [courier, setCourier] = useState('Gojek / GoSend');
  const [trackingNumber, setTrackingNumber] = useState(generateJastipRef);
  const [category, setCategory] = useState('Makanan Cepat Saji (Hangat)');
  const [studentQuery, setStudentQuery] = useState('');
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [wilayah, setWilayah] = useState('');
  const [daerah, setDaerah] = useState('');
  const [rackLocation, setRackLocation] = useState('JSTP-01');
  const [notes, setNotes] = useState('');
  const [proofDataUrl, setProofDataUrl] = useState<string | null>(null);

const formatClock = () =>
  new Date().toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }) + ' WIB';

  const [clockText, setClockText] = useState(formatClock);
  const [students, setStudents] = useState<Student[]>([]);
  const [daftarWilayah, setDaftarWilayah] = useState<WilayahItem[]>([]);
  const [activeJastip, setActiveJastip] = useState<PackageItem[]>([]);
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const loadActiveJastip = useCallback(async () => {
    try {
      const list = await packagesApi.getAll({ type: 'jastip' });
      setActiveJastip(
        list.filter((p) => p.status === 'diterima_petugas' || p.status === 'diterima_pengurus')
      );
    } catch {
      // Ignore
    }
  }, []);

  useEffect(() => {
    studentsApi.getAll().then(setStudents).catch(() => {});
    wilayahApi.getAll().then(setDaftarWilayah).catch(() => {});
    const initTimer = setTimeout(() => {
      void loadActiveJastip();
    }, 0);

    const timer = setInterval(() => setClockText(formatClock()), 1000);
    return () => {
      clearTimeout(initTimer);
      clearInterval(timer);
    };
  }, [loadActiveJastip]);

  const filteredStudents = useMemo(() => {
    const q = studentQuery.trim().toLowerCase();
    if (!q || selectedStudent?.nama_lengkap === studentQuery) return [];
    return students
      .filter(
        (s) =>
          s.nama_lengkap.toLowerCase().includes(q) ||
          s.niup.toLowerCase().includes(q)
      )
      .slice(0, 6);
  }, [studentQuery, students, selectedStudent]);

  const daerahOptions = useMemo(() => {
    return daftarWilayah.find((w) => w.value === wilayah)?.daerah || [];
  }, [daftarWilayah, wilayah]);

  const handleSelectStudent = (s: Student) => {
    setSelectedStudent(s);
    setStudentQuery(s.nama_lengkap);
    setWilayah(s.wilayah || '');
    setDaerah(s.daerah || '');
  };

  const handlePhoto = async (source: 'camera' | 'gallery') => {
    try {
      const res =
        source === 'camera'
          ? await pickImageFromCamera({ maxWidth: 1000, quality: 0.7 })
          : await pickImageFromLibrary({ maxWidth: 1000, quality: 0.7 });
      if (res) {
        setProofDataUrl(res.dataUrl);
        showToast(`Foto titipan dikompresi (${res.sizeKB} KB)`, 'success');
      }
    } catch (err: any) {
      showToast(err?.message || 'Gagal mengambil foto', 'error');
    }
  };

  const handleSubmit = async () => {
    if (!studentQuery.trim()) {
      showToast('Nama santri penerima wajib diisi', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const now = new Date();
      const arrivalTime = now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
      const created = await packagesApi.create({
        trackingNumber: trackingNumber.trim() || generateJastipRef(),
        courier,
        recipientId: selectedStudent?.niup || 'MANUAL',
        recipientName: studentQuery.trim(),
        asrama: selectedStudent?.jenis_kelamin?.toLowerCase().includes('perempuan')
          ? 'Putri'
          : 'Putra',
        wilayah: wilayah.trim() || 'Pos Paket Pusat',
        daerah: daerah.trim() || 'Pos Paket Pusat',
        type: 'jastip',
        category,
        arrivalTime,
        dateReceived: now.toISOString().slice(0, 10),
        kondisi: 'baik',
        rackLocation: rackLocation.trim() || 'JSTP-01',
        notes: notes.trim() || undefined,
        operator: currentUser?.name || 'Petugas Pos',
      });

      if (proofDataUrl) {
        await packagesApi.uploadProof(created.id, proofDataUrl);
      }

      showToast(`Jastip ${created.id} tercatat!`, 'success');
      setTrackingNumber(generateJastipRef());
      setStudentQuery('');
      setSelectedStudent(null);
      setNotes('');
      setProofDataUrl(null);
      loadActiveJastip();
      refreshCounts();
      onOpenLabelPrint(created);
    } catch (err: any) {
      showToast(err?.response?.data?.message || 'Gagal menyimpan paket jastip', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <KeyboardScreen>
      {/* Live Clock Warning Banner */}
      <View style={[styles.clockBanner, { backgroundColor: colors.warningSoft, borderColor: colors.warning }]}>
        <View style={styles.clockRow}>
          <UtensilsCrossed size={18} color={colors.warning} />
          <Text style={[styles.clockTitle, { color: colors.text }]}>Layanan Jastip (24 Jam)</Text>
        </View>
        <View style={styles.clockMeta}>
          <Clock size={14} color={colors.warning} />
          <Text style={[styles.clockVal, { color: colors.warning }]}>{clockText}</Text>
        </View>
      </View>

      <AppInput
        label="Kode / Resi Jastip"
        value={trackingNumber}
        onChangeText={setTrackingNumber}
        rightElement={
          <Pressable onPress={() => setIsScannerOpen(true)} style={styles.inlineIcon}>
            <Camera size={18} color={colors.primary} />
          </Pressable>
        }
      />

      <SelectField
        label="Kurir / Jasa Titip"
        selected={courier}
        onSelect={setCourier}
        options={DAFTAR_KURIR_JASTIP.map((c) => ({ label: c, value: c }))}
      />

      <SectionLabel label="Kategori Barang" />
      <ChipGroup
        wrap
        variant="soft"
        selected={category}
        onSelect={setCategory}
        options={[
          { label: 'Makanan Hangat', value: 'Makanan Cepat Saji (Hangat)' },
          { label: 'Minuman / Dingin', value: 'Minuman / Makanan Dingin' },
          { label: 'Titipan Wali / Obat', value: 'Titipan Keluarga / Obat' },
        ]}
      />

      <AppInput
        label="Cari Santri Penerima"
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
                NIUP {s.niup} • {s.wilayah}
              </Text>
            </Pressable>
          ))}
        </View>
      )}

      <SelectField
        label="Wilayah"
        placeholder="Pilih wilayah (opsional)"
        selected={wilayah}
        onSelect={(v) => {
          setWilayah(v);
          setDaerah('');
        }}
        options={[
          { label: 'Semua Wilayah', value: '' },
          ...daftarWilayah.map((w) => ({ label: formatWilayahName(w.label), value: w.value })),
        ]}
      />

      {daerahOptions.length > 0 && (
        <SelectField
          label="Daerah"
          placeholder="Pilih daerah..."
          selected={daerah}
          onSelect={setDaerah}
          options={daerahOptions.map((d) => ({ label: d, value: d }))}
        />
      )}

      <AppInput label="Rak Jastip" value={rackLocation} onChangeText={setRackLocation} />
      <AppInput
        label="Catatan"
        value={notes}
        onChangeText={setNotes}
        placeholder="Contoh: Bakso 2 porsi, harus segera diambil"
      />

      {/* Optional Photo */}
      <SectionLabel label="Foto Titipan (Opsional)" />
      <View style={styles.photoRow}>
        <Pressable
          onPress={() => handlePhoto('camera')}
          style={[styles.photoBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}
        >
          <Camera size={16} color={colors.primary} />
          <Text style={[styles.photoBtnText, { color: colors.text }]}>Kamera</Text>
        </Pressable>
        <Pressable
          onPress={() => handlePhoto('gallery')}
          style={[styles.photoBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}
        >
          <ImageIcon size={16} color={colors.primary} />
          <Text style={[styles.photoBtnText, { color: colors.text }]}>Galeri</Text>
        </Pressable>
      </View>

      {proofDataUrl && (
        <Image source={{ uri: proofDataUrl }} style={styles.previewImg} resizeMode="cover" />
      )}

      <PrimaryButton
        title="Catat Jastip & Cetak Label"
        onPress={handleSubmit}
        loading={submitting}
        color={colors.warning}
        icon={<Printer size={16} color="#ffffff" />}
      />

      {/* Active Jastip Queue */}
      <Text style={[styles.queueTitle, { color: colors.text }]}>
        Antrean Jastip Aktif ({activeJastip.length})
      </Text>
      {activeJastip.map((pkg) => (
        <PackageCard key={pkg.id} pkg={pkg} onPrint={onOpenLabelPrint} />
      ))}

      <CameraScannerModal
        isOpen={isScannerOpen}
        onClose={() => setIsScannerOpen(false)}
        onScanSuccess={(code) => setTrackingNumber(code)}
      />
    </KeyboardScreen>
  );
};

const styles = StyleSheet.create({
  clockBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
  },
  clockRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  clockTitle: { fontSize: 14, fontWeight: '800' },
  clockMeta: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  clockVal: { fontSize: 12, fontWeight: '800' },
  inlineIcon: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  suggestBox: { borderRadius: RADIUS.md, borderWidth: 1, overflow: 'hidden' },
  suggestRow: { padding: 12, borderBottomWidth: 1, gap: 2 },
  suggestName: { fontSize: 13, fontWeight: '700' },
  suggestMeta: { fontSize: 11 },
  photoRow: { flexDirection: 'row', gap: 10 },
  photoBtn: {
    flex: 1,
    minHeight: 44,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  photoBtnText: { fontSize: 12, fontWeight: '700' },
  previewImg: { width: '100%', height: 150, borderRadius: RADIUS.md },
  queueTitle: { fontSize: 14, fontWeight: '800', marginTop: 8 },
});
