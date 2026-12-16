import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Edit2, Plus, Search, Trash2, Users } from 'lucide-react-native';
import { studentsApi, wilayahApi } from '../services/api';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import { useDebounce } from '../hooks/useDebounce';
import { Student, WilayahItem } from '../types';
import {
  AppInput,
  ConfirmModal,
  PrimaryButton,
  SectionLabel,
  SegmentedControl,
  SelectField,
} from '../components/ui/FormFields';
import { BottomSheet } from '../components/ui/BottomSheet';
import { formatTitleCase, formatWilayahName } from '../utils/pengasuh';
import { RADIUS, SPACING } from '../constants/theme';

export const StudentsScreen: React.FC = () => {
  const { colors } = useTheme();
  const { showToast } = useToast();

  const [students, setStudents] = useState<Student[]>([]);
  const [daftarWilayah, setDaftarWilayah] = useState<WilayahItem[]>([]);
  const [wilayahFilter, setWilayahFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const debouncedSearch = useDebounce(searchQuery, 350);
  const [loading, setLoading] = useState(false);

  // Modal Form
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [niup, setNiup] = useState('');
  const [namaLengkap, setNamaLengkap] = useState('');
  const [jenisKelamin, setJenisKelamin] = useState('Laki-laki');
  const [wilayah, setWilayah] = useState('');
  const [daerah, setDaerah] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Student | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    wilayahApi.getAll().then(setDaftarWilayah).catch(() => {});
  }, []);

  const fetchStudents = useCallback(async () => {
    await Promise.resolve();
    setLoading(true);
    try {
      const data = await studentsApi.getAll({
        search: debouncedSearch.trim() || undefined,
        wilayah: wilayahFilter,
      });
      setStudents(data);
    } catch {
      showToast('Gagal memuat data santri', 'error');
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, wilayahFilter, showToast]);

  useEffect(() => {
    const t = setTimeout(() => {
      void fetchStudents();
    }, 0);
    return () => clearTimeout(t);
  }, [fetchStudents]);

  const daerahOptions = useMemo(() => {
    const base = daftarWilayah.find((w) => w.value === wilayah)?.daerah || [];
    if (daerah && !base.includes(daerah)) {
      return [daerah, ...base];
    }
    return base;
  }, [daftarWilayah, wilayah, daerah]);

  const openAdd = () => {
    setEditingStudent(null);
    setNiup('');
    setNamaLengkap('');
    setJenisKelamin('Laki-laki');
    const firstW = daftarWilayah[0]?.value || '';
    setWilayah(firstW);
    setDaerah(daftarWilayah[0]?.daerah?.[0] || '');
    setIsModalOpen(true);
  };

  const openEdit = (st: Student) => {
    setEditingStudent(st);
    setNiup(st.niup);
    setNamaLengkap(formatTitleCase(st.nama_lengkap));
    setJenisKelamin(st.jenis_kelamin || 'Laki-laki');
    setWilayah(st.wilayah || '');
    setDaerah(st.daerah || '');
    setIsModalOpen(true);
  };

  const handleSubmit = async () => {
    if (!niup.trim() || !namaLengkap.trim()) {
      showToast('NIUP dan Nama Lengkap wajib diisi', 'error');
      return;
    }

    const formattedName = formatTitleCase(namaLengkap);
    setSubmitting(true);
    try {
      if (editingStudent) {
        await studentsApi.update(editingStudent.niup, {
          nama_lengkap: formattedName,
          jenis_kelamin: jenisKelamin,
          wilayah: wilayah.trim() || 'Pusat',
          daerah: daerah.trim() || 'Pusat',
        });
        showToast('Data santri diperbarui', 'success');
      } else {
        await studentsApi.create({
          niup: niup.trim(),
          nama_lengkap: formattedName,
          jenis_kelamin: jenisKelamin,
          wilayah: wilayah.trim() || 'Pusat',
          daerah: daerah.trim() || 'Pusat',
        });
        showToast('Santri baru ditambahkan', 'success');
      }
      setIsModalOpen(false);
      fetchStudents();
    } catch (err: any) {
      showToast(err?.response?.data?.message || 'Gagal menyimpan data santri', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = (st: Student) => {
    setDeleteTarget(st);
  };

  const confirmDelete = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      await studentsApi.delete(deleteTarget.niup);
      showToast('Santri dihapus', 'success');
      setStudents((prev) => prev.filter((s) => s.niup !== deleteTarget.niup));
      setDeleteTarget(null);
    } catch (err: any) {
      showToast(err?.response?.data?.message || 'Gagal menghapus santri', 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <FlatList
        data={students}
        keyExtractor={(item) => item.niup}
        contentContainerStyle={styles.listContent}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={fetchStudents} />}
        ListHeaderComponent={
          <View style={styles.headerWrap}>
            <View style={styles.topRow}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.title, { color: colors.text }]}>Basis Data Santri</Text>
                <Text style={[styles.sub, { color: colors.textMuted }]}>
                  {students.length} data ditampilkan
                </Text>
              </View>
              <Pressable
                onPress={openAdd}
                style={[styles.addBtn, { backgroundColor: colors.primary }]}
              >
                <Plus size={16} color="#ffffff" />
                <Text style={styles.addBtnText}>Tambah</Text>
              </Pressable>
            </View>

            <AppInput
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="Cari NIUP atau nama santri..."
              rightElement={<Search size={17} color={colors.textMuted} />}
            />

            {daftarWilayah.length > 0 && (
              <SelectField
                pill
                placeholder="Semua Wilayah"
                selected={wilayahFilter}
                onSelect={setWilayahFilter}
                options={[
                  { label: 'Semua Wilayah', value: 'all' },
                  ...daftarWilayah.map((w) => ({
                    label: formatWilayahName(w.label),
                    value: w.value,
                  })),
                ]}
              />
            )}
          </View>
        }
        renderItem={({ item }) => (
          <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={styles.cardBody}>
              <Text style={[styles.name, { color: colors.text }]}>
                {formatTitleCase(item.nama_lengkap)}
              </Text>
              <Text style={[styles.meta, { color: colors.textMuted }]}>
                NIUP: {item.niup} • {item.jenis_kelamin}
              </Text>
              <Text style={[styles.meta, { color: colors.textSecondary }]}>
                {formatWilayahName(item.wilayah)} • {item.daerah || '-'}
              </Text>
            </View>
            <View style={styles.cardActions}>
              <Pressable
                onPress={() => openEdit(item)}
                style={[styles.iconBtn, { backgroundColor: colors.surfaceSecondary }]}
                accessibilityLabel="Edit santri"
              >
                <Edit2 size={15} color={colors.primary} />
              </Pressable>
              <Pressable
                onPress={() => handleDelete(item)}
                style={[styles.iconBtn, { backgroundColor: colors.dangerSoft }]}
                accessibilityLabel="Hapus santri"
              >
                <Trash2 size={15} color={colors.danger} />
              </Pressable>
            </View>
          </View>
        )}
        ListEmptyComponent={
          <View style={[styles.emptyBox, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Users size={32} color={colors.textMuted} />
            <Text style={[styles.emptyTitle, { color: colors.text }]}>Data Santri Kosong</Text>
          </View>
        }
      />

      <BottomSheet
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingStudent ? 'Edit Data Santri' : 'Tambah Santri Baru'}
      >
        <View style={styles.sheetWrap}>
          <AppInput
            label="NIUP"
            required
            value={niup}
            onChangeText={setNiup}
            editable={!editingStudent}
            keyboardType="number-pad"
            placeholder="Nomor Induk Santri"
          />
          <AppInput
            label="Nama Lengkap"
            required
            value={namaLengkap}
            onChangeText={setNamaLengkap}
            placeholder="Nama lengkap santri"
          />

          <SectionLabel label="Jenis Kelamin" />
          <SegmentedControl
            selected={jenisKelamin}
            onSelect={setJenisKelamin}
            options={[
              { label: 'Laki-laki', value: 'Laki-laki' },
              { label: 'Perempuan', value: 'Perempuan' },
            ]}
          />

          <SelectField
            label="Wilayah"
            placeholder="Pilih wilayah..."
            selected={wilayah}
            onSelect={(v) => {
              setWilayah(v);
              const nextDaerah = daftarWilayah.find((w) => w.value === v)?.daerah?.[0] || '';
              setDaerah(nextDaerah);
            }}
            options={daftarWilayah.map((w) => ({
              label: formatWilayahName(w.label),
              value: w.value,
            }))}
          />

          <SelectField
            label="Daerah"
            placeholder="Pilih daerah..."
            selected={daerah}
            onSelect={setDaerah}
            options={daerahOptions.map((d) => ({ label: d, value: d }))}
          />

          <PrimaryButton
            title={editingStudent ? 'Simpan Perubahan' : 'Simpan Santri'}
            onPress={handleSubmit}
            loading={submitting}
          />
        </View>
      </BottomSheet>

      <ConfirmModal
        isOpen={!!deleteTarget}
        title="Hapus Santri"
        message={
          deleteTarget
            ? `Hapus data ${formatTitleCase(deleteTarget.nama_lengkap)} (NIUP ${deleteTarget.niup}) secara permanen?`
            : ''
        }
        confirmLabel="Hapus"
        cancelLabel="Batal"
        destructive
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  listContent: { padding: SPACING.lg, paddingBottom: 32 },
  headerWrap: { gap: 10, marginBottom: 14 },
  topRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  title: { fontSize: 16, fontWeight: '900' },
  sub: { fontSize: 11, marginTop: 2 },
  addBtn: {
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: RADIUS.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  addBtnText: { color: '#ffffff', fontSize: 12, fontWeight: '800' },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    marginBottom: 10,
    gap: 10,
  },
  cardBody: { flex: 1, gap: 2 },
  name: { fontSize: 14, fontWeight: '800' },
  meta: { fontSize: 11 },
  cardActions: { flexDirection: 'row', gap: 8 },
  iconBtn: {
    width: 44,
    height: 44,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyBox: {
    padding: 28,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    alignItems: 'center',
    gap: 6,
  },
  emptyTitle: { fontSize: 14, fontWeight: '800' },
  sheetWrap: { gap: 12 },
});
