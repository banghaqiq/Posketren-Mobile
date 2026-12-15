import React, { useState } from 'react';
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Moon,
  RotateCcw,
  Server,
  Sun,
  User,
} from 'lucide-react-native';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import {
  authApi,
  getBackendOrigin,
  setCustomBackendUrl,
  testBackendConnection,
} from '../services/api';
import { BottomSheet } from '../components/ui/BottomSheet';
import { RADIUS, SPACING } from '../constants/theme';

export const LoginScreen: React.FC = () => {
  const { loginSuccess } = useAuth();
  const { theme, colors, toggleTheme } = useTheme();
  const { showToast } = useToast();
  const insets = useSafeAreaInsets();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Server settings modal
  const [showServerModal, setShowServerModal] = useState(false);
  const [backendUrlInput, setBackendUrlInput] = useState(() => getBackendOrigin());
  const [activeServerLabel, setActiveServerLabel] = useState(() => getBackendOrigin());
  const [testingConn, setTestingConn] = useState(false);
  const [testResult, setTestResult] = useState<{
    ok: boolean;
    message: string;
    latencyMs: number;
  } | null>(null);

  const handleLogin = async () => {
    if (!username.trim() || !password) {
      setErrorMessage('Username dan kata sandi wajib diisi.');
      return;
    }

    setLoading(true);
    setErrorMessage(null);

    try {
      const response = await authApi.login(username.trim().toLowerCase(), password);
      showToast(`Selamat datang, ${response.user.name}!`, 'success');
      loginSuccess(response.user);
    } catch (err: any) {
      const msg =
        err?.response?.data?.message ||
        (err?.code === 'ERR_NETWORK'
          ? 'Gagal terhubung ke server Backend. Cek alamat server di ikon Server (kanan atas).'
          : 'Gagal login. Periksa kembali username dan kata sandi.');
      setErrorMessage(typeof msg === 'string' ? msg : 'Gagal login.');
      showToast(typeof msg === 'string' ? msg : 'Gagal login.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleTestConnection = async () => {
    setTestingConn(true);
    setTestResult(null);
    const res = await testBackendConnection(backendUrlInput);
    setTestResult(res);
    setTestingConn(false);
  };

  const handleSaveServer = async () => {
    const saved = await setCustomBackendUrl(backendUrlInput);
    setBackendUrlInput(saved);
    setActiveServerLabel(saved);
    setShowServerModal(false);
    setTestResult(null);
    showToast('Alamat server Backend berhasil disimpan', 'success');
  };

  const handleResetServer = async () => {
    const fallback = await setCustomBackendUrl('');
    setBackendUrlInput(fallback);
    setActiveServerLabel(fallback);
    setTestResult(null);
    showToast('Alamat server dikembalikan ke default', 'info');
  };

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: colors.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          { paddingTop: insets.top + 16, paddingBottom: Math.max(insets.bottom, 24) },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        {/* Top Bar */}
        <View style={styles.topBar}>
          <View style={styles.brandRow}>
            <View style={[styles.logoBox, { backgroundColor: '#ffffff', borderColor: colors.border, borderWidth: 1 }]}>
              <Image
                source={require('../../assets/logo-aplikasi.webp')}
                style={styles.logoImage}
                resizeMode="contain"
              />
            </View>
            <View>
              <Text style={[styles.brandName, { color: colors.text }]}>Paket In</Text>
              <Text style={[styles.brandSub, { color: colors.textMuted }]}>PP. Nurul Jadid</Text>
            </View>
          </View>

          <View style={styles.topActions}>
            <Pressable
              onPress={() => setShowServerModal(true)}
              style={[
                styles.iconBtn,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
              accessibilityLabel="Pengaturan Server Backend"
            >
              <Server size={18} color={colors.primary} />
            </Pressable>
            <Pressable
              onPress={toggleTheme}
              style={[
                styles.iconBtn,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
              accessibilityLabel="Ganti Tema"
            >
              {theme === 'dark' ? (
                <Sun size={18} color="#fbbf24" />
              ) : (
                <Moon size={18} color={colors.textSecondary} />
              )}
            </Pressable>
          </View>
        </View>

        {/* Login Card */}
        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View style={styles.cardHeader}>
            <View style={[styles.badge, { backgroundColor: colors.primarySoft }]}>
              <Text style={[styles.badgeText, { color: colors.primary }]}>PORTAL PETUGAS NATIVE</Text>
            </View>
            <Text style={[styles.title, { color: colors.text }]}>Masuk ke Paket In</Text>
            <Text style={[styles.subtitle, { color: colors.textMuted }]}>
              Gunakan akun resmi Petugas Pos, Biro Keamanan, atau Administrator.
            </Text>
          </View>

          {errorMessage && (
            <View
              style={[
                styles.errorBox,
                { backgroundColor: colors.dangerSoft, borderColor: colors.danger },
              ]}
            >
              <AlertCircle size={16} color={colors.danger} />
              <Text style={[styles.errorText, { color: colors.danger }]}>{errorMessage}</Text>
            </View>
          )}

          {/* Username */}
          <View style={styles.inputGroup}>
            <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>Username</Text>
            <View
              style={[
                styles.inputWrap,
                { backgroundColor: colors.surfaceSecondary, borderColor: colors.border },
              ]}
            >
              <User size={16} color={colors.textMuted} />
              <TextInput
                value={username}
                onChangeText={setUsername}
                placeholder="Masukkan username"
                placeholderTextColor={colors.textMuted}
                autoCapitalize="none"
                autoCorrect={false}
                returnKeyType="next"
                style={[styles.input, { color: colors.text }]}
              />
            </View>
          </View>

          {/* Password */}
          <View style={styles.inputGroup}>
            <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>Kata Sandi</Text>
            <View
              style={[
                styles.inputWrap,
                { backgroundColor: colors.surfaceSecondary, borderColor: colors.border },
              ]}
            >
              <Lock size={16} color={colors.textMuted} />
              <TextInput
                value={password}
                onChangeText={setPassword}
                placeholder="Masukkan kata sandi"
                placeholderTextColor={colors.textMuted}
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                returnKeyType="done"
                onSubmitEditing={handleLogin}
                style={[styles.input, { color: colors.text }]}
              />
              <Pressable
                onPress={() => setShowPassword((v) => !v)}
                style={styles.eyeBtn}
                accessibilityLabel="Tampilkan atau sembunyikan kata sandi"
              >
                {showPassword ? (
                  <EyeOff size={18} color={colors.textMuted} />
                ) : (
                  <Eye size={18} color={colors.textMuted} />
                )}
              </Pressable>
            </View>
          </View>

          <Pressable
            onPress={handleLogin}
            disabled={loading}
            style={({ pressed }) => [
              styles.submitBtn,
              { backgroundColor: colors.primary, opacity: loading ? 0.6 : pressed ? 0.92 : 1 },
            ]}
          >
            {loading ? (
              <ActivityIndicator size="small" color="#ffffff" />
            ) : (
              <>
                <Text style={styles.submitText}>Masuk Sistem</Text>
                <ArrowRight size={17} color="#ffffff" />
              </>
            )}
          </Pressable>

          <Pressable onPress={() => setShowServerModal(true)} style={styles.serverChip}>
            <Server size={12} color={colors.textMuted} />
            <Text style={[styles.serverText, { color: colors.textMuted }]} numberOfLines={1}>
              Server: {activeServerLabel}
            </Text>
          </Pressable>
        </View>

        <Text style={[styles.footerText, { color: colors.textMuted }]}>
          Paket In • Pondok Pesantren Nurul Jadid Paiton
        </Text>
      </ScrollView>

      {/* Server Settings BottomSheet */}
      <BottomSheet
        isOpen={showServerModal}
        onClose={() => setShowServerModal(false)}
        title="Pengaturan Server Backend"
        subtitle="Ubah URL server tanpa perlu rebuild aplikasi"
      >
        <View style={styles.modalWrap}>
          <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
            URL Server Backend (tanpa /api)
          </Text>
          <View
            style={[
              styles.inputWrap,
              { backgroundColor: colors.surfaceSecondary, borderColor: colors.border },
            ]}
          >
            <Server size={16} color={colors.textMuted} />
            <TextInput
              value={backendUrlInput}
              onChangeText={setBackendUrlInput}
              placeholder="https://posketren-backend-production.up.railway.app"
              placeholderTextColor={colors.textMuted}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="url"
              style={[styles.input, { color: colors.text }]}
            />
          </View>

          {testResult && (
            <View
              style={[
                styles.errorBox,
                {
                  backgroundColor: testResult.ok ? colors.successSoft : colors.dangerSoft,
                  borderColor: testResult.ok ? colors.success : colors.danger,
                },
              ]}
            >
              {testResult.ok ? (
                <CheckCircle2 size={16} color={colors.success} />
              ) : (
                <AlertCircle size={16} color={colors.danger} />
              )}
              <Text
                style={[
                  styles.errorText,
                  { color: testResult.ok ? colors.success : colors.danger },
                ]}
              >
                {testResult.message} ({testResult.latencyMs}ms)
              </Text>
            </View>
          )}

          <View style={styles.modalBtnRow}>
            <Pressable
              onPress={handleTestConnection}
              disabled={testingConn}
              style={[
                styles.modalSecBtn,
                { backgroundColor: colors.surfaceSecondary, borderColor: colors.border },
              ]}
            >
              {testingConn ? (
                <ActivityIndicator size="small" color={colors.primary} />
              ) : (
                <Text style={[styles.modalSecText, { color: colors.text }]}>Tes Koneksi</Text>
              )}
            </Pressable>

            <Pressable
              onPress={handleResetServer}
              style={[
                styles.modalResetBtn,
                { backgroundColor: colors.surfaceSecondary, borderColor: colors.border },
              ]}
              accessibilityLabel="Reset Server Default"
            >
              <RotateCcw size={16} color={colors.textSecondary} />
            </Pressable>
          </View>

          <Pressable
            onPress={handleSaveServer}
            style={[styles.submitBtn, { backgroundColor: colors.primary }]}
          >
            <Text style={styles.submitText}>Simpan Alamat Server</Text>
          </Pressable>
        </View>
      </BottomSheet>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: {
    flexGrow: 1,
    paddingHorizontal: SPACING.lg,
    justifyContent: 'space-between',
    gap: 20,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  logoBox: {
    width: 44,
    height: 44,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  logoImage: {
    width: 40,
    height: 40,
  },
  brandName: { fontSize: 15, fontWeight: '900' },
  brandSub: { fontSize: 11, fontWeight: '600' },
  topActions: { flexDirection: 'row', gap: 8 },
  iconBtn: {
    width: 44,
    height: 44,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    borderRadius: RADIUS.xxl,
    borderWidth: 1,
    padding: SPACING.xl,
    gap: 16,
  },
  cardHeader: { gap: 6 },
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.full,
  },
  badgeText: { fontSize: 10, fontWeight: '800', letterSpacing: 0.4 },
  title: { fontSize: 22, fontWeight: '900' },
  subtitle: { fontSize: 13, lineHeight: 19 },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: RADIUS.md,
    borderWidth: 1,
  },
  errorText: { flex: 1, fontSize: 12, fontWeight: '700' },
  inputGroup: { gap: 6 },
  inputLabel: { fontSize: 12, fontWeight: '700' },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    paddingHorizontal: 12,
    minHeight: 48,
  },
  input: { flex: 1, fontSize: 14, fontWeight: '600', paddingVertical: 10 },
  eyeBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  submitBtn: {
    minHeight: 48,
    borderRadius: RADIUS.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  submitText: { color: '#ffffff', fontSize: 14, fontWeight: '800' },
  serverChip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 6,
  },
  serverText: { fontSize: 11, fontWeight: '600' },
  footerText: { textAlign: 'center', fontSize: 11, fontWeight: '600' },
  modalWrap: { gap: 12 },
  modalBtnRow: { flexDirection: 'row', gap: 10 },
  modalSecBtn: {
    flex: 1,
    minHeight: 46,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalSecText: { fontSize: 13, fontWeight: '700' },
  modalResetBtn: {
    width: 46,
    minHeight: 46,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
