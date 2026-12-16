import React, { useCallback, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Easing,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Building,
  CheckCircle2,
  ChevronRight,
  FileSpreadsheet,
  LayoutDashboard,
  LogOut,
  Menu,
  PackagePlus,
  RotateCcw,
  ShieldAlert,
  UserCheck,
  Users,
  UtensilsCrossed,
  X,
} from 'lucide-react-native';

import { useAuth, PackageCounts } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { ROLE_ALLOWED_TABS } from '../constants/config';
import { PackageItem, Role } from '../types';
import { getRoleLabel } from '../utils/pengasuh';

import { HeaderBar } from '../components/HeaderBar';
import { ConfirmModal } from '../components/ui/FormFields';
import { LabelPrintModal } from '../components/modal/LabelPrintModal';

import { LoginScreen } from '../screens/LoginScreen';
import { DashboardScreen } from '../screens/DashboardScreen';
import { PaketMasukRegulerScreen } from '../screens/PaketMasukRegulerScreen';
import { PaketMasukJastipScreen } from '../screens/PaketMasukJastipScreen';
import { ValidationScreen } from '../screens/ValidationScreen';
import { ManifestScreen } from '../screens/ManifestScreen';
import { ConfiscatedScreen } from '../screens/ConfiscatedScreen';
import { RtsScreen } from '../screens/RtsScreen';
import { StudentsScreen } from '../screens/StudentsScreen';
import { OperatorsScreen } from '../screens/OperatorsScreen';
import { RADIUS, SPACING } from '../constants/theme';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

const SCREEN_TITLES: Record<string, string> = {
  dashboard: 'Beranda KPI',
  input_reguler: 'Paket Reguler',
  input_jastip: 'Jastip 24 Jam',
  validation: 'Validasi Paket',
  manifest: 'Manifest Paket',
  confiscated: 'Log Penyitaan',
  rts: 'Protokol RTS',
  students: 'Data Santri',
  operators: 'Manajemen Petugas',
};

const AccessDeniedScreen: React.FC<{ moduleName: string }> = ({ moduleName }) => {
  const { colors } = useTheme();
  return (
    <View style={[styles.deniedWrap, { backgroundColor: colors.background }]}>
      <View style={[styles.deniedCard, { backgroundColor: colors.surface, borderColor: colors.danger }]}>
        <ShieldAlert size={36} color={colors.danger} />
        <Text style={[styles.deniedTitle, { color: colors.text }]}>Akses Ditolak (403)</Text>
        <Text style={[styles.deniedSub, { color: colors.textMuted }]}>
          Peran akun Anda tidak diizinkan mengakses modul {moduleName}.
        </Text>
      </View>
    </View>
  );
};

interface DrawerMenuItem {
  id: string;
  label: string;
  icon: any;
  roles: Role[];
  group: 'operasional' | 'master';
}

const DRAWER_ITEMS: DrawerMenuItem[] = [
  { id: 'input_jastip', label: 'Layanan Jastip 24 Jam', icon: UtensilsCrossed, roles: ['admin', 'petugaspos'], group: 'operasional' },
  { id: 'confiscated', label: 'Log Penyitaan Keamanan', icon: ShieldAlert, roles: ['admin', 'keamanan'], group: 'operasional' },
  { id: 'rts', label: 'Protokol RTS (Return)', icon: RotateCcw, roles: ['admin', 'keamanan'], group: 'operasional' },
  { id: 'students', label: 'Basis Data Santri', icon: Users, roles: ['admin'], group: 'master' },
  { id: 'operators', label: 'Manajemen Petugas', icon: UserCheck, roles: ['admin'], group: 'master' },
];

interface MainTabsProps {
  role: Role;
  packageCounts: PackageCounts;
  onOpenDrawer: () => void;
  onOpenLabelPrint: (pkg: PackageItem) => void;
}

const MainTabs: React.FC<MainTabsProps> = React.memo(({
  role,
  packageCounts,
  onOpenDrawer,
  onOpenLabelPrint,
}) => {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const allowedTabs = ROLE_ALLOWED_TABS[role] || ['dashboard'];
  const isAllowed = (id: string) => allowedTabs.includes(id);

  const renderTabButton = (props: any) => {
    const { onPress, onLongPress, accessibilityState, children, style } = props;
    const focused = accessibilityState?.selected;
    return (
      <Pressable
        onPress={onPress}
        onLongPress={onLongPress}
        android_ripple={{ color: colors.primarySoft, borderless: false }}
        style={({ pressed }) => [
          style,
          styles.tabBtnBound,
          focused && { backgroundColor: colors.primarySoft },
          pressed && { opacity: 0.78 },
        ]}
      >
        {children}
      </Pressable>
    );
  };

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        animation: 'shift',
        header: () => (
          <HeaderBar
            title={SCREEN_TITLES[route.name] || 'Paket In'}
            onOpenDrawer={onOpenDrawer}
          />
        ),
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          height: 62 + insets.bottom,
          paddingBottom: Math.max(insets.bottom, 6),
          paddingTop: 4,
          paddingHorizontal: 6,
          overflow: 'hidden',
        },
        tabBarItemStyle: {
          borderRadius: RADIUS.md,
          marginHorizontal: 2,
          overflow: 'hidden',
        },
        tabBarButton: renderTabButton,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarLabelStyle: { fontSize: 10, fontWeight: '700' },
      })}
    >
      <Tab.Screen
        name="dashboard"
        options={{
          title: 'Beranda',
          tabBarIcon: ({ color, size }) => <LayoutDashboard size={size} color={color} />,
        }}
      >
        {({ navigation }) => (
          <DashboardScreen
            onNavigateTab={(tabId) => {
              if (isAllowed(tabId)) navigation.navigate(tabId);
            }}
            onOpenLabelPrint={onOpenLabelPrint}
          />
        )}
      </Tab.Screen>

      {role === 'keamanan' ? (
        <Tab.Screen
          name="confiscated"
          options={{
            title: 'Sita',
            tabBarBadge: packageCounts.confiscated ? packageCounts.confiscated : undefined,
            tabBarIcon: ({ color, size }) => <ShieldAlert size={size} color={color} />,
          }}
        >
          {() => <ConfiscatedScreen />}
        </Tab.Screen>
      ) : (
        <Tab.Screen
          name="input_reguler"
          options={{
            title: 'Terima',
            tabBarIcon: ({ color, size }) => <PackagePlus size={size} color={color} />,
          }}
        >
          {() => <PaketMasukRegulerScreen onOpenLabelPrint={onOpenLabelPrint} />}
        </Tab.Screen>
      )}

      <Tab.Screen
        name="validation"
        options={{
          title: 'Validasi',
          tabBarBadge: packageCounts.active ? packageCounts.active : undefined,
          tabBarIcon: ({ color, size }) => <CheckCircle2 size={size} color={color} />,
        }}
      >
        {() => <ValidationScreen onOpenLabelPrint={onOpenLabelPrint} />}
      </Tab.Screen>

      <Tab.Screen
        name="manifest"
        options={{
          title: 'Manifest',
          tabBarIcon: ({ color, size }) => <FileSpreadsheet size={size} color={color} />,
        }}
      >
        {({ navigation }) => (
          <ManifestScreen
            onOpenLabelPrint={onOpenLabelPrint}
            onNavigateTab={(tabId) => {
              if (isAllowed(tabId)) navigation.navigate(tabId);
            }}
          />
        )}
      </Tab.Screen>

      <Tab.Screen
        name="__menu__"
        options={{
          title: 'Menu',
          tabBarIcon: ({ color, size }) => <Menu size={size} color={color} />,
        }}
        listeners={{
          tabPress: (e) => {
            e.preventDefault();
            onOpenDrawer();
          },
        }}
      >
        {() => null}
      </Tab.Screen>

      {/* Drawer-accessible screens kept inside Tab.Navigator so Bottom Bar remains visible */}
      <Tab.Screen name="input_jastip" options={{ tabBarItemStyle: { display: 'none' } }}>
        {() =>
          isAllowed('input_jastip') ? (
            <PaketMasukJastipScreen onOpenLabelPrint={onOpenLabelPrint} />
          ) : (
            <AccessDeniedScreen moduleName="Layanan Jastip" />
          )
        }
      </Tab.Screen>

      {role !== 'keamanan' && (
        <Tab.Screen name="confiscated" options={{ tabBarItemStyle: { display: 'none' } }}>
          {() =>
            isAllowed('confiscated') ? (
              <ConfiscatedScreen />
            ) : (
              <AccessDeniedScreen moduleName="Log Penyitaan" />
            )
          }
        </Tab.Screen>
      )}

      <Tab.Screen name="rts" options={{ tabBarItemStyle: { display: 'none' } }}>
        {() =>
          isAllowed('rts') ? (
            <RtsScreen />
          ) : (
            <AccessDeniedScreen moduleName="Protokol RTS" />
          )
        }
      </Tab.Screen>

      <Tab.Screen name="students" options={{ tabBarItemStyle: { display: 'none' } }}>
        {() =>
          isAllowed('students') ? (
            <StudentsScreen />
          ) : (
            <AccessDeniedScreen moduleName="Basis Data Santri" />
          )
        }
      </Tab.Screen>

      <Tab.Screen name="operators" options={{ tabBarItemStyle: { display: 'none' } }}>
        {() =>
          isAllowed('operators') ? (
            <OperatorsScreen />
          ) : (
            <AccessDeniedScreen moduleName="Manajemen Petugas" />
          )
        }
      </Tab.Screen>
    </Tab.Navigator>
  );
});

MainTabs.displayName = 'MainTabs';

export const RootNavigator: React.FC = () => {
  const { currentUser, loadingInitial, packageCounts, logout } = useAuth();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();

  const [drawerMounted, setDrawerMounted] = useState(false);
  const [confirmLogoutOpen, setConfirmLogoutOpen] = useState(false);
  const [printablePkg, setPrintablePkg] = useState<PackageItem | null>(null);

  const [drawerSlide] = useState(() => new Animated.Value(360));
  const [backdropFade] = useState(() => new Animated.Value(0));
  const navRef = useRef<any>(null);

  const openDrawer = useCallback(() => {
    setDrawerMounted(true);
    Animated.parallel([
      Animated.timing(backdropFade, {
        toValue: 1,
        duration: 220,
        useNativeDriver: true,
      }),
      Animated.timing(drawerSlide, {
        toValue: 0,
        duration: 240,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();
  }, [backdropFade, drawerSlide]);

  const closeDrawer = useCallback(() => {
    Animated.parallel([
      Animated.timing(backdropFade, {
        toValue: 0,
        duration: 180,
        useNativeDriver: true,
      }),
      Animated.timing(drawerSlide, {
        toValue: 360,
        duration: 200,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start(() => setDrawerMounted(false));
  }, [backdropFade, drawerSlide]);

  if (loadingInitial) {
    return (
      <View style={[styles.splash, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={[styles.splashText, { color: colors.textMuted }]}>
          Memuat Sistem Paket In...
        </Text>
      </View>
    );
  }

  const role: Role = currentUser?.role || 'petugaspos';
  const allowedTabs = ROLE_ALLOWED_TABS[role] || ['dashboard'];
  const isAllowed = (id: string) => allowedTabs.includes(id);

  const navigateFromDrawer = (screenId: string) => {
    closeDrawer();
    if (!isAllowed(screenId) || !navRef.current) return;
    navRef.current.navigate('MainTabs', { screen: screenId });
  };

  const operationalItems = DRAWER_ITEMS.filter(
    (item) => item.group === 'operasional' && item.roles.includes(role)
  );
  const masterItems = DRAWER_ITEMS.filter(
    (item) => item.group === 'master' && item.roles.includes(role)
  );

  const renderDrawerGroup = (title: string, items: DrawerMenuItem[]) => {
    if (items.length === 0) return null;
    return (
      <View style={styles.drawerGroup}>
        <Text style={[styles.drawerGroupLabel, { color: colors.textMuted }]}>{title}</Text>
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <Pressable
              key={item.id}
              onPress={() => navigateFromDrawer(item.id)}
              style={({ pressed }) => [
                styles.drawerItem,
                {
                  backgroundColor: pressed ? colors.surfaceSecondary : 'transparent',
                },
              ]}
            >
              <View style={styles.drawerItemLeft}>
                <View style={[styles.drawerIconWrap, { backgroundColor: colors.primarySoft }]}>
                  <Icon size={17} color={colors.primary} />
                </View>
                <Text style={[styles.drawerItemText, { color: colors.text }]}>
                  {item.label}
                </Text>
              </View>
              <ChevronRight size={16} color={colors.textMuted} />
            </Pressable>
          );
        })}
      </View>
    );
  };

  return (
    <NavigationContainer ref={navRef}>
      {!currentUser ? (
        <Stack.Navigator screenOptions={{ headerShown: false }}>
          <Stack.Screen name="Login" component={LoginScreen} />
        </Stack.Navigator>
      ) : (
        <>
          <Stack.Navigator screenOptions={{ headerShown: false }}>
            <Stack.Screen name="MainTabs">
              {() => (
                <MainTabs
                  role={role}
                  packageCounts={packageCounts}
                  onOpenDrawer={openDrawer}
                  onOpenLabelPrint={setPrintablePkg}
                />
              )}
            </Stack.Screen>
          </Stack.Navigator>

          {/* Animated Slide Drawer Modal */}
          <Modal
            visible={drawerMounted}
            transparent
            animationType="none"
            statusBarTranslucent
            onRequestClose={closeDrawer}
          >
            <View style={styles.drawerOverlay}>
              <Animated.View style={[styles.drawerBackdrop, { opacity: backdropFade }]}>
                <Pressable style={StyleSheet.absoluteFill} onPress={closeDrawer} />
              </Animated.View>
              <Animated.View
                style={[
                  styles.drawerSheet,
                  {
                    backgroundColor: colors.surface,
                    paddingTop: insets.top + 14,
                    paddingBottom: Math.max(insets.bottom, 16),
                    transform: [{ translateX: drawerSlide }],
                  },
                ]}
              >
                <View style={[styles.drawerHeader, { borderBottomColor: colors.border }]}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.drawerTitle, { color: colors.text }]}>Menu & Master Data</Text>
                    <Text style={[styles.drawerSub, { color: colors.textMuted }]}>Paket In • Nurul Jadid</Text>
                  </View>
                  <Pressable
                    onPress={closeDrawer}
                    style={[styles.closeBtn, { backgroundColor: colors.surfaceSecondary }]}
                    accessibilityLabel="Tutup Menu"
                  >
                    <X size={18} color={colors.text} />
                  </Pressable>
                </View>

                <View style={[styles.profileCard, { backgroundColor: colors.surfaceSecondary, borderColor: colors.border }]}>
                  <View style={[styles.profileAvatar, { backgroundColor: colors.primary }]}>
                    <Text style={styles.profileInitial}>
                      {currentUser.name.slice(0, 1).toUpperCase()}
                    </Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.profileName, { color: colors.text }]} numberOfLines={1}>
                      {currentUser.name}
                    </Text>
                    <Text style={[styles.profileUser, { color: colors.textMuted }]}>
                      @{currentUser.username} • {getRoleLabel(currentUser.role)}
                    </Text>
                    {currentUser.wilayah ? (
                      <View style={styles.wilayahRow}>
                        <Building size={11} color={colors.primary} />
                        <Text style={[styles.wilayahText, { color: colors.primary }]} numberOfLines={1}>
                          {currentUser.wilayah}
                        </Text>
                      </View>
                    ) : null}
                  </View>
                </View>

                <ScrollView style={styles.drawerList} contentContainerStyle={{ gap: 14 }}>
                  {renderDrawerGroup('Operasional Harian', operationalItems)}
                  {operationalItems.length > 0 && masterItems.length > 0 && (
                    <View style={[styles.drawerDivider, { backgroundColor: colors.border }]} />
                  )}
                  {renderDrawerGroup('Master Data', masterItems)}
                </ScrollView>

                <Pressable
                  onPress={() => {
                    closeDrawer();
                    setConfirmLogoutOpen(true);
                  }}
                  style={({ pressed }) => [
                    styles.logoutBtn,
                    {
                      backgroundColor: colors.dangerSoft,
                      borderColor: 'rgba(239, 68, 68, 0.35)',
                      opacity: pressed ? 0.85 : 1,
                    },
                  ]}
                >
                  <LogOut size={16} color={colors.danger} />
                  <Text style={[styles.logoutText, { color: colors.danger }]}>Keluar Akun Petugas</Text>
                </Pressable>
              </Animated.View>
            </View>
          </Modal>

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

          <LabelPrintModal
            isOpen={!!printablePkg}
            onClose={() => setPrintablePkg(null)}
            pkg={printablePkg}
          />
        </>
      )}
    </NavigationContainer>
  );
};

const styles = StyleSheet.create({
  splash: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  splashText: { fontSize: 13, fontWeight: '700' },
  tabBtnBound: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: RADIUS.md,
    overflow: 'hidden',
  },
  deniedWrap: { flex: 1, padding: 24, justifyContent: 'center' },
  deniedCard: {
    padding: 24,
    borderRadius: RADIUS.xxl,
    borderWidth: 1,
    alignItems: 'center',
    gap: 10,
  },
  deniedTitle: { fontSize: 16, fontWeight: '900' },
  deniedSub: { fontSize: 12, textAlign: 'center', lineHeight: 18 },
  drawerOverlay: { flex: 1, flexDirection: 'row', justifyContent: 'flex-end' },
  drawerBackdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(15, 23, 42, 0.58)',
  },
  drawerSheet: {
    width: '84%',
    maxWidth: 340,
    height: '100%',
    paddingHorizontal: SPACING.lg,
    gap: 14,
    elevation: 20,
  },
  drawerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 12,
    paddingRight: 2,
    borderBottomWidth: 1,
    gap: 12,
  },
  drawerTitle: { fontSize: 15, fontWeight: '900' },
  drawerSub: { fontSize: 11 },
  closeBtn: {
    width: 42,
    height: 42,
    borderRadius: RADIUS.full,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 2,
  },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
  },
  profileAvatar: {
    width: 42,
    height: 42,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileInitial: { color: '#ffffff', fontSize: 16, fontWeight: '900' },
  profileName: { fontSize: 13, fontWeight: '800' },
  profileUser: { fontSize: 11 },
  wilayahRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 },
  wilayahText: { fontSize: 10, fontWeight: '700', flex: 1 },
  drawerList: { flex: 1 },
  drawerGroup: { gap: 4 },
  drawerGroupLabel: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    paddingHorizontal: 10,
    marginBottom: 2,
  },
  drawerDivider: {
    height: 1,
    marginHorizontal: 10,
  },
  drawerItem: {
    minHeight: 46,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: RADIUS.md,
  },
  drawerItemLeft: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
  drawerIconWrap: {
    width: 34,
    height: 34,
    borderRadius: RADIUS.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  drawerItemText: { fontSize: 13, fontWeight: '700', flex: 1 },
  logoutBtn: {
    minHeight: 46,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  logoutText: { fontSize: 13, fontWeight: '700' },
});
