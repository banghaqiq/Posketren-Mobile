import React, { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LogOut, Menu, Moon, Sun } from 'lucide-react-native';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { ConfirmModal } from './ui/FormFields';
import { getRoleLabel } from '../utils/pengasuh';
import { RADIUS, SPACING } from '../constants/theme';

interface HeaderBarProps {
  title: string;
  onOpenDrawer?: () => void;
}

export const HeaderBar: React.FC<HeaderBarProps> = ({ title, onOpenDrawer }) => {
  const { currentUser, logout } = useAuth();
  const { theme, colors, toggleTheme } = useTheme();
  const insets = useSafeAreaInsets();
  const [confirmLogoutOpen, setConfirmLogoutOpen] = useState(false);

  const roleInfo = (() => {
    const label = getRoleLabel(currentUser?.role);
    switch (currentUser?.role) {
      case 'admin':
        return { label, bg: colors.primarySoft, text: colors.primary };
      case 'keamanan':
        return { label, bg: colors.dangerSoft, text: colors.danger };
      default:
        return { label, bg: colors.successSoft, text: colors.success };
    }
  })();

  const confirmLogout = () => {
    setConfirmLogoutOpen(true);
  };

  return (
    <View
      style={[
        styles.container,
        {
          paddingTop: insets.top + 8,
          backgroundColor: colors.surface,
          borderBottomColor: colors.border,
        },
      ]}
    >
      <View style={styles.leftRow}>
        {onOpenDrawer && (
          <Pressable
            onPress={onOpenDrawer}
            style={[styles.iconBtn, { backgroundColor: colors.surfaceSecondary }]}
            accessibilityLabel="Buka Menu"
          >
            <Menu size={18} color={colors.text} />
          </Pressable>
        )}
        <View style={[styles.logoBox, { backgroundColor: '#ffffff', borderColor: colors.border, borderWidth: 1 }]}>
          <Image
            source={require('../../assets/favicon.webp')}
            style={styles.logoImage}
            resizeMode="contain"
          />
        </View>
        <View style={styles.titleWrap}>
          <View style={styles.brandRow}>
            <Text style={[styles.brandText, { color: colors.text }]}>Paket In</Text>
          </View>
          <Text
            style={[styles.subtitle, { color: colors.textMuted }]}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.85}
          >
            {title}
          </Text>
        </View>
      </View>

      <View style={styles.rightRow}>
        {currentUser && (
          <View style={[styles.roleBadge, { backgroundColor: roleInfo.bg }]}>
            <Text style={[styles.roleText, { color: roleInfo.text }]}>{roleInfo.label}</Text>
          </View>
        )}

        <Pressable
          onPress={toggleTheme}
          style={[styles.iconBtn, { backgroundColor: colors.surfaceSecondary }]}
          accessibilityLabel="Ubah Tema Gelap atau Terang"
        >
          {theme === 'dark' ? (
            <Sun size={18} color="#fbbf24" />
          ) : (
            <Moon size={18} color={colors.textSecondary} />
          )}
        </Pressable>

        {currentUser && (
          <Pressable
            onPress={confirmLogout}
            style={[
              styles.iconBtn,
              { backgroundColor: colors.dangerSoft, borderColor: colors.danger, borderWidth: 1 },
            ]}
            accessibilityLabel="Keluar Akun"
          >
            <LogOut size={16} color={colors.danger} />
          </Pressable>
        )}
      </View>

      <ConfirmModal
        isOpen={confirmLogoutOpen}
        title="Keluar Akun"
        message="Yakin ingin keluar dari akun petugas?"
        confirmLabel="Keluar"
        cancelLabel="Batal"
        destructive
        onCancel={() => setConfirmLogoutOpen(false)}
        onConfirm={() => {
          setConfirmLogoutOpen(false);
          void logout();
        }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingBottom: 10,
    borderBottomWidth: 1,
  },
  leftRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  logoBox: {
    width: 36,
    height: 36,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  logoImage: {
    width: 30,
    height: 30,
  },
  titleWrap: {
    flex: 1,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  brandText: {
    fontSize: 13,
    fontWeight: '900',
    letterSpacing: 0.3,
  },
  njBadge: {
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 5,
  },
  njText: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: '800',
  },
  subtitle: {
    fontSize: 11,
    fontWeight: '600',
    marginTop: 1,
  },
  rightRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  roleBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: RADIUS.full,
  },
  roleText: {
    fontSize: 10,
    fontWeight: '800',
  },
  iconBtn: {
    width: 44,
    height: 44,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
