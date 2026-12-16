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
  Edit2,
  Plus,
  Search,
  Trash2,
  Unlock,
  UserCheck,
} from 'lucide-react-native';
import { operatorsApi, wilayahApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import { Operator, Role } from '../types';
import {
  AppInput,
  ChipGroup,
  ConfirmModal,
  PrimaryButton,
  SectionLabel,
  SelectField,
} from '../components/ui/FormFields';
import { BottomSheet } from '../components/ui/BottomSheet';
import { pickImageFromLibrary } from '../utils/imageUtils';
import { formatWilayahName, getRoleLabel } from '../utils/pengasuh';
import { RADIUS, SPACING } from '../constants/theme';

export const OperatorsScreen: React.FC = () => {
  const { currentUser } = useAuth();
  const { colors } = useTheme();
  const { showToast } = useToast();

  const [operators, setOperators] = useState<Operator[]>([]);
  const [daftarWilayah, setDaftarWilayah] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);

  // Modal Form
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingOp, setEditingOp] = useState<Operator | null>(null);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState<Role>('petugaspos');
  const [wilayah, setWilayah] = useState('');
  const [photo, setPhoto] = useState<string | undefined>(undefined);
  const [submitting, setSubmitting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Operator | null>(null);
  const [deleting, setDeleting] = useState(false);

  const fetchOperators = useCallback(async () => {
    await Promise.resolve();
    setLoading(true);
    try {
      const data = await operatorsApi.getAll();
      setOperators(data);
    } catch {
      showToast('Gagal memuat daftar petugas', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    const t = setTimeout(() => {
      void fetchOperators();
    }, 0);
    wilayahApi.getNames().then(setDaftarWilayah).catch(() => {});
    return () => clearTimeout(t);
  }, [fetchOperators]);

  const filtered = operators.filter(
    (op) =>
      op.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      op.username.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const openAdd = () => {
    setEditingOp(null);
    setUsername('');
    setPassword('');
    setName('');
    setRole('petugaspos');
    setWilayah(daftarWilayah[0] || '');
    setPhoto(undefined);
    setIsModalOpen(true);
  };

  const openEdit = (op: Operator) => {
    setEditingOp(op);
    setUsername(op.username);
    setPassword('');
    setName(op.name);
    setRole(op.role);
    setWilayah(op.wilayah || daftarWilayah[0] || '');
    setPhoto(op.photo || undefined);
    setIsModalOpen(true);
  };

  const handlePickPhoto = async () => {
    try {
      const res = await pickImageFromLibrary({ maxWidth: 600, quality: 0.75 });
      if (res) {
        setPhoto(res.dataUrl);
      }
    } catch (err: any) {
      showToast(err?.message || 'Gagal memilih foto', 'error');
    }
  };

  const handleSubmit = async () => {
    if (!username.trim() || !name.trim()) {
      showToast('Username dan nama wajib diisi', 'error');
      return;
    }
    if (!editingOp && password.trim().length < 6) {
      showToast('Kata sandi minimal 6 karakter', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const payload: any = {
        username: username.trim().toLowerCase(),
        name: name.trim(),
        role,
        wilayah: role === 'keamanan' ? wilayah : undefined,
        ...(photo ? { photo } : {}),
      };
      if (password.trim()) {
        payload.password = password.trim();
      }

      if (editingOp) {
        await operatorsApi.update(editingOp.id, payload);
        showToast('Data petugas diperbarui', 'success');
      } else {
        await operatorsApi.create(payload);
        showToast('Petugas baru ditambahkan', 'success');
      }
      setIsModalOpen(false);
      fetchOperators();
    } catch (err: any) {
      showToast(err?.response?.data?.message || 'Gagal menyimpan petugas', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleUnlock = async (op: Operator) => {
    try {
      await operatorsApi.unlock(op.id);
      showToast(`Kunci akun @${op.username} dibuka`, 'success');
      fetchOperators();
    } catch {
      showToast('Gagal membuka kunci akun', 'error');
    }
  };

  const handleDelete = (op: Operator) => {
    if (op.id === currentUser?.id) {
      showToast('Tidak dapat menghapus akun sendiri', 'warning');
      return;
    }
    setDeleteTarget(op);
  };

  const confirmDelete = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      await operatorsApi.delete(deleteTarget.id);
      showToast('Akun petugas dihapus', 'success');
      setOperators((prev) => prev.filter((o) => o.id !== deleteTarget.id));
      setDeleteTarget(null);
    } catch (err: any) {
      showToast(err?.response?.data?.message || 'Gagal menghapus petugas', 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={fetchOperators} />}
        ListHeaderComponent={
          <View style={styles.headerWrap}>
            <View style={styles.topRow}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.title, { color: colors.text }]}>Manajemen Petugas</Text>
                <Text style={[styles.sub, { color: colors.textMuted }]}>
                  Kelola akun admin, petugas pos, dan biro keamanan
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
              placeholder="Cari nama atau username..."
              rightElement={<Search size={17} color={colors.textMuted} />}
            />
          </View>
        }
        renderItem={({ item }) => {
          const isLocked =
            !!item.locked_until && new Date(item.locked_until) > new Date();
          return (
            <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              {item.photo ? (
                <Image source={{ uri: item.photo }} style={styles.avatar} />
              ) : (
                <View style={[styles.avatarPlaceholder, { backgroundColor: colors.primarySoft }]}>
                  <Text style={[styles.avatarText, { color: colors.primary }]}>
                    {item.name.slice(0, 2).toUpperCase()}
                  </Text>
                </View>
              )}
              <View style={styles.cardBody}>
                <Text style={[styles.name, { color: colors.text }]}>{item.name}</Text>
                <Text style={[styles.meta, { color: colors.textMuted }]}>
                  @{item.username} • {getRoleLabel(item.role)}
                </Text>
                <Text
                  style={[
                    styles.meta,
                    { color: item.role === 'keamanan' && item.wilayah ? colors.primary : colors.textSecondary },
                  ]}
                  numberOfLines={1}
                >
                  {item.role === 'keamanan' && item.wilayah
                    ? formatWilayahName(item.wilayah)
                    : 'Semua Wilayah'}
                </Text>
                {isLocked && (
                  <Text style={[styles.lockedText, { color: colors.danger }]}>
                    Akun Terkunci (Lockout)
                  </Text>
                )}
              </View>
              <View style={styles.actions}>
                {isLocked && (
                  <Pressable
                    onPress={() => handleUnlock(item)}
                    style={[styles.iconBtn, { backgroundColor: colors.warningSoft }]}
                    accessibilityLabel="Buka Kunci Akun"
                  >
                    <Unlock size={15} color={colors.warning} />
                  </Pressable>
                )}
                <Pressable
                  onPress={() => openEdit(item)}
                  style={[styles.iconBtn, { backgroundColor: colors.surfaceSecondary }]}
                  accessibilityLabel="Edit Petugas"
                >
                  <Edit2 size={15} color={colors.primary} />
                </Pressable>
                {item.id !== currentUser?.id && (
                  <Pressable
                    onPress={() => handleDelete(item)}
                    style={[styles.iconBtn, { backgroundColor: colors.dangerSoft }]}
                    accessibilityLabel="Hapus Petugas"
                  >
                    <Trash2 size={15} color={colors.danger} />
                  </Pressable>
                )}
              </View>
            </View>
          );
        }}
        ListEmptyComponent={
          <View style={[styles.emptyBox, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <UserCheck size={32} color={colors.textMuted} />
            <Text style={[styles.emptyTitle, { color: colors.text }]}>Belum Ada Data Petugas</Text>
          </View>
        }
      />

      <BottomSheet
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingOp ? 'Edit Petugas' : 'Tambah Petugas Baru'}
      >
        <View style={styles.sheetWrap}>
          <AppInput
            label="Username"
            required
            value={username}
            onChangeText={setUsername}
            autoCapitalize="none"
            placeholder="Tanpa spasi (mis. petugas1)"
          />
          <AppInput
            label="Nama Lengkap"
            required
            value={name}
            onChangeText={setName}
            placeholder="Nama lengkap petugas"
          />
          <AppInput
            label={editingOp ? 'Kata Sandi Baru (Kosongkan jika tetap)' : 'Kata Sandi'}
            required={!editingOp}
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            placeholder="Minimal 6 karakter"
          />

          <SectionLabel label="Peran (Role)" />
          <ChipGroup
            wrap
            variant="soft"
            selected={role}
            onSelect={(v) => setRole(v as Role)}
            options={[
              { label: 'Petugas Pos', value: 'petugaspos' },
              { label: 'Biro Keamanan', value: 'keamanan' },
              { label: 'Administrator', value: 'admin' },
            ]}
          />

          {role === 'keamanan' && daftarWilayah.length > 0 && (
            <SelectField
              label="Wilayah Tugas Keamanan"
              placeholder="Pilih wilayah tugas..."
              selected={wilayah}
              onSelect={setWilayah}
              options={daftarWilayah.map((w) => ({
                label: formatWilayahName(w),
                value: w,
              }))}
            />
          )}

          <View style={styles.photoSection}>
            <SectionLabel label="Foto Profil (Opsional)" />
            <Pressable
              onPress={handlePickPhoto}
              style={[
                styles.photoBtn,
                { backgroundColor: colors.surfaceSecondary, borderColor: colors.border },
              ]}
            >
              {photo ? (
                <Image source={{ uri: photo }} style={styles.photoPreviewThumb} />
              ) : (
                <Camera size={16} color={colors.primary} />
              )}
              <Text style={[styles.photoText, { color: colors.text }]}>
                {photo ? 'Ganti Foto Profil' : 'Pilih Foto Profil'}
              </Text>
            </Pressable>
          </View>

          <PrimaryButton
            title={editingOp ? 'Simpan Perubahan' : 'Buat Akun Petugas'}
            onPress={handleSubmit}
            loading={submitting}
          />
        </View>
      </BottomSheet>

      <ConfirmModal
        isOpen={!!deleteTarget}
        title="Hapus Petugas"
        message={
          deleteTarget
            ? `Hapus akun @${deleteTarget.username} (${deleteTarget.name}) secara permanen?`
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
    padding: 12,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    marginBottom: 10,
    gap: 10,
  },
  avatar: { width: 42, height: 42, borderRadius: RADIUS.md },
  avatarPlaceholder: {
    width: 42,
    height: 42,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontSize: 13, fontWeight: '900' },
  cardBody: { flex: 1, gap: 2 },
  name: { fontSize: 14, fontWeight: '800' },
  meta: { fontSize: 11 },
  lockedText: { fontSize: 10, fontWeight: '800', marginTop: 2 },
  actions: { flexDirection: 'row', gap: 6 },
  iconBtn: {
    width: 42,
    height: 42,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyBox: {
    padding: 28,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    alignItems: 'center',
  },
  emptyTitle: { fontSize: 14, fontWeight: '800' },
  sheetWrap: { gap: 12 },
  photoSection: { gap: 6, marginBottom: 4 },
  photoBtn: {
    minHeight: 46,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingHorizontal: 12,
  },
  photoPreviewThumb: { width: 28, height: 28, borderRadius: RADIUS.sm },
  photoText: { fontSize: 12, fontWeight: '700' },
});
