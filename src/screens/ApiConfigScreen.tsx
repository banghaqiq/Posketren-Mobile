import React, { useCallback, useEffect, useState } from 'react';
import { RefreshControl, StyleSheet, Text, View } from 'react-native';
import { RefreshCw, Save, Server } from 'lucide-react-native';
import { configApi } from '../services/api';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import { ApiConfigData } from '../types';
import {
  AppInput,
  ChipGroup,
  KeyboardScreen,
  PrimaryButton,
  SectionLabel,
} from '../components/ui/FormFields';
import { RADIUS } from '../constants/theme';

export const ApiConfigScreen: React.FC = () => {
  const { colors } = useTheme();
  const { showToast } = useToast();

  const [config, setConfig] = useState<ApiConfigData | null>(null);
  const [baseUrl, setBaseUrl] = useState('');
  const [token, setToken] = useState('');
  const [syncFrequency, setSyncFrequency] = useState<'hourly' | 'daily' | 'weekly' | 'manual'>('daily');
  const [mappingJsonStr, setMappingJsonStr] = useState('{}');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [syncing, setSyncing] = useState(false);

  const fetchConfig = useCallback(async () => {
    await Promise.resolve();
    setLoading(true);
    try {
      const data = await configApi.get();
      setConfig(data);
      setBaseUrl(data.baseUrl || '');
      setToken(data.token || '');
      setSyncFrequency(data.syncFrequency || 'daily');
      setMappingJsonStr(JSON.stringify(data.mapping_json || {}, null, 2));
    } catch {
      showToast('Gagal memuat konfigurasi API SIM', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    const t = setTimeout(() => {
      void fetchConfig();
    }, 0);
    return () => clearTimeout(t);
  }, [fetchConfig]);

  const handleSave = async () => {
    let parsedMapping: Record<string, string> = {};
    if (mappingJsonStr.trim()) {
      try {
        parsedMapping = JSON.parse(mappingJsonStr);
      } catch {
        showToast('Format JSON Mapping tidak valid!', 'error');
        return;
      }
    }

    setSaving(true);
    try {
      await configApi.update({
        baseUrl: baseUrl.trim(),
        token: token.trim(),
        syncFrequency,
        mapping_json: parsedMapping,
      });
      showToast('Konfigurasi API berhasil disimpan', 'success');
      fetchConfig();
    } catch (err: any) {
      showToast(err?.response?.data?.message || 'Gagal menyimpan konfigurasi', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleSync = async () => {
    setSyncing(true);
    try {
      const res = await configApi.triggerCron();
      showToast(`Sinkronisasi selesai (${res.recordsUpdated} pembaruan)`, 'success');
      fetchConfig();
    } catch (err: any) {
      showToast(err?.response?.data?.message || 'Gagal menjalankan sinkronisasi', 'error');
    } finally {
      setSyncing(false);
    }
  };

  return (
    <KeyboardScreen
      refreshControl={<RefreshControl refreshing={loading} onRefresh={fetchConfig} />}
    >
      <View style={[styles.banner, { backgroundColor: colors.primaryDark }]}>
        <Server size={22} color="#ffffff" />
        <View style={{ flex: 1 }}>
          <Text style={styles.bannerTitle}>Sinkronisasi Server Pusat (SIM)</Text>
          <Text style={styles.bannerSub}>
            Terakhir: {config?.lastSyncTime || '-'} • Status: {config?.lastSyncStatus || '-'}
          </Text>
        </View>
      </View>

      <AppInput
        label="Base URL API SIM Pesantren"
        value={baseUrl}
        onChangeText={setBaseUrl}
        autoCapitalize="none"
        keyboardType="url"
        placeholder="https://sim.nuruljadid.net/api/v1"
      />

      <AppInput
        label="Bearer Token"
        value={token}
        onChangeText={setToken}
        autoCapitalize="none"
        placeholder="Masukkan token baru atau biarkan tersamarkan"
      />

      <SectionLabel label="Frekuensi Sinkronisasi" />
      <ChipGroup
        selected={syncFrequency}
        onSelect={(v) => setSyncFrequency(v as any)}
        options={[
          { label: 'Setiap Jam', value: 'hourly' },
          { label: 'Harian', value: 'daily' },
          { label: 'Mingguan', value: 'weekly' },
          { label: 'Manual', value: 'manual' },
        ]}
      />

      <AppInput
        label="Mapping JSON Field Santri"
        value={mappingJsonStr}
        onChangeText={setMappingJsonStr}
        multiline
        autoCapitalize="none"
        style={styles.jsonInput}
      />

      <PrimaryButton
        title="Simpan Konfigurasi API"
        onPress={handleSave}
        loading={saving}
        icon={<Save size={16} color="#ffffff" />}
      />

      <PrimaryButton
        title="Jalankan Sinkronisasi Sekarang"
        onPress={handleSync}
        loading={syncing}
        color={colors.success}
        icon={<RefreshCw size={16} color="#ffffff" />}
      />
    </KeyboardScreen>
  );
};

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 16,
    borderRadius: RADIUS.xl,
  },
  bannerTitle: { color: '#ffffff', fontSize: 15, fontWeight: '900' },
  bannerSub: { color: '#dbeafe', fontSize: 11, marginTop: 2 },
  jsonInput: { minHeight: 110, textAlignVertical: 'top' },
});
