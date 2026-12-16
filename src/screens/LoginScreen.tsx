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
  Eye,
  EyeOff,
  Lock,
  Moon,
  Sun,
  User,
} from 'lucide-react-native';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import { authApi } from '../services/api';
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
          ? 'Gagal terhubung ke server. Periksa koneksi internet Anda.'
          : 'Gagal login. Periksa kembali username dan kata sandi.');
      setErrorMessage(typeof msg === 'string' ? msg : 'Gagal login.');
      showToast(typeof msg === 'string' ? msg : 'Gagal login.', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: colors.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          { paddingTop: insets.top + 14, paddingBottom: Math.max(insets.bottom + 20, 32) },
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

        {/* Login Card */}
        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View style={styles.cardHeader}>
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
        </View>

        <Text style={[styles.footerText, { color: colors.textMuted }]}>
          Paket In • Pondok Pesantren Nurul Jadid Paiton
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: {
    flexGrow: 1,
    paddingHorizontal: SPACING.lg,
    justifyContent: 'center',
    gap: 24,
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
  footerText: { textAlign: 'center', fontSize: 11, fontWeight: '600', paddingBottom: 4 },
});
