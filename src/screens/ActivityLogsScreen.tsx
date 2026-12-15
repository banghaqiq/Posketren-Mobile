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
import { ChevronLeft, ChevronRight, History, Trash2 } from 'lucide-react-native';
import { logsApi } from '../services/api';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import { ActivityLogItem } from '../types';
import { ChipGroup } from '../components/ui/FormFields';
import { RADIUS, SPACING } from '../constants/theme';

export const ActivityLogsScreen: React.FC = () => {
  const { colors } = useTheme();
  const { showToast } = useToast();

  const [logs, setLogs] = useState<ActivityLogItem[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [typeFilter, setTypeFilter] = useState('all');
  const [loading, setLoading] = useState(false);

  const fetchLogs = useCallback(async () => {
    await Promise.resolve();
    setLoading(true);
    try {
      const res = await logsApi.getAll(
        page,
        15,
        typeFilter === 'all' ? undefined : typeFilter
      );
      setLogs(res.data || []);
      setTotalPages(res.meta?.totalPages || 1);
    } catch {
      showToast('Gagal memuat audit log', 'error');
    } finally {
      setLoading(false);
    }
  }, [page, typeFilter, showToast]);

  useEffect(() => {
    const t = setTimeout(() => {
      void fetchLogs();
    }, 0);
    return () => clearTimeout(t);
  }, [fetchLogs]);

  const handleCleanupOld = () => {
    Alert.alert('Bersihkan Log Lama', 'Hapus log aktivitas yang berusia lebih dari 7 hari?', [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Bersihkan',
        style: 'destructive',
        onPress: async () => {
          try {
            const res = await logsApi.cleanup(7, false);
            showToast(res?.message || 'Log lama dibersihkan', 'success');
            setPage(1);
            fetchLogs();
          } catch {
            showToast('Gagal membersihkan log', 'error');
          }
        },
      },
    ]);
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <FlatList
        data={logs}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={fetchLogs} />}
        ListHeaderComponent={
          <View style={styles.headerWrap}>
            <View style={styles.topRow}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.title, { color: colors.text }]}>Catatan Aktivitas Sistem</Text>
                <Text style={[styles.sub, { color: colors.textMuted }]}>
                  Halaman {page} dari {totalPages}
                </Text>
              </View>
              <Pressable
                onPress={handleCleanupOld}
                style={[styles.cleanBtn, { backgroundColor: colors.dangerSoft, borderColor: colors.danger }]}
              >
                <Trash2 size={14} color={colors.danger} />
                <Text style={[styles.cleanText, { color: colors.danger }]}>&gt;7 Hari</Text>
              </Pressable>
            </View>

            <ChipGroup
              selected={typeFilter}
              onSelect={(v) => {
                setTypeFilter(v);
                setPage(1);
              }}
              options={[
                { label: 'Semua', value: 'all' },
                { label: 'Paket Masuk', value: 'package_in' },
                { label: 'Jastip', value: 'jastip_in' },
                { label: 'Serah Terima', value: 'delivery' },
                { label: 'Penyitaan', value: 'confiscation' },
                { label: 'RTS', value: 'rts' },
                { label: 'Login', value: 'login' },
              ]}
            />
          </View>
        }
        renderItem={({ item }) => (
          <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={styles.cardTop}>
              <Text style={[styles.logTitle, { color: colors.text }]}>{item.title}</Text>
              <View style={[styles.typeBadge, { backgroundColor: colors.primarySoft }]}>
                <Text style={[styles.typeText, { color: colors.primary }]}>{item.type}</Text>
              </View>
            </View>
            <Text style={[styles.logDesc, { color: colors.textSecondary }]}>{item.description}</Text>
            <Text style={[styles.logMeta, { color: colors.textMuted }]}>
              Oleh: {item.operator} • {new Date(item.created_at || item.timestamp).toLocaleString('id-ID')}
            </Text>
          </View>
        )}
        ListFooterComponent={
          totalPages > 1 ? (
            <View style={styles.pagerRow}>
              <Pressable
                onPress={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1}
                style={[styles.pagerBtn, { backgroundColor: colors.surface, borderColor: colors.border, opacity: page <= 1 ? 0.4 : 1 }]}
              >
                <ChevronLeft size={16} color={colors.text} />
                <Text style={[styles.pagerText, { color: colors.text }]}>Sebelumnya</Text>
              </Pressable>
              <Pressable
                onPress={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page >= totalPages}
                style={[styles.pagerBtn, { backgroundColor: colors.surface, borderColor: colors.border, opacity: page >= totalPages ? 0.4 : 1 }]}
              >
                <Text style={[styles.pagerText, { color: colors.text }]}>Berikutnya</Text>
                <ChevronRight size={16} color={colors.text} />
              </Pressable>
            </View>
          ) : undefined
        }
        ListEmptyComponent={
          <View style={[styles.emptyBox, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <History size={32} color={colors.textMuted} />
            <Text style={[styles.emptyTitle, { color: colors.text }]}>Belum Ada Catatan Aktivitas</Text>
          </View>
        }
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
  cleanBtn: {
    minHeight: 40,
    paddingHorizontal: 12,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  cleanText: { fontSize: 11, fontWeight: '800' },
  card: {
    padding: 14,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    marginBottom: 10,
    gap: 5,
  },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  logTitle: { flex: 1, fontSize: 13, fontWeight: '800' },
  typeBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: RADIUS.full },
  typeText: { fontSize: 10, fontWeight: '800' },
  logDesc: { fontSize: 12, lineHeight: 17 },
  logMeta: { fontSize: 10, fontWeight: '600', marginTop: 2 },
  pagerRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 10, marginTop: 6 },
  pagerBtn: {
    flex: 1,
    minHeight: 44,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  pagerText: { fontSize: 12, fontWeight: '700' },
  emptyBox: {
    padding: 28,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    alignItems: 'center',
  },
  emptyTitle: { fontSize: 14, fontWeight: '800' },
});
