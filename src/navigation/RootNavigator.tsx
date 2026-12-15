import React, { useState } from 'react';
import {
  ActivityIndicator,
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
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  PackagePlus,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  UserCheck,
  Users,
  UtensilsCrossed,
  X,
} from 'lucide-react-native';

import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { ROLE_ALLOWED_TABS } from '../constants/config';
import { PackageItem, Role } from '../types';

import { HeaderBar } from '../components/HeaderBar';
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
import { ApiConfigScreen } from '../screens/ApiConfigScreen';
import { ActivityLogsScreen } from '../screens/ActivityLogsScreen';
import { RADIUS, SPACING } from '../constants/theme';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

const SCREEN_TITLES: Record<string, string> = {
  dashboard: 'Dashboard KPI',
  input_reguler: 'Paket Reguler Masuk',
  input_jastip: 'Layanan Jastip (24 Jam)',
  validation: 'Validasi & Penyerahan',
  manifest: 'Manifest Ekspedisi',
  confiscated: 'Log Penyitaan Keamanan',
  rts: 'Protokol RTS (Return)',
  students: 'Basis Data Santri',
  operators: 'Manajemen Petugas',
  sync: 'Sinkronisasi API SIM',
  logs: 'Catatan Audit Aktivitas',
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
}

const DRAWER_ITEMS: DrawerMenuItem[] = [
  { id: 'input_jastip', label: 'Layanan Jastip 24 Jam', icon: UtensilsCrossed, roles: ['admin', 'petugaspos'] },
  { id: 'confiscated', label: 'Log Penyitaan Keamanan', icon: ShieldAlert, roles: ['admin', 'keamanan'] },
  { id: 'rts', label: 'Protokol RTS (Return)', icon: RotateCcw, roles: ['admin', 'keamanan'] },
  { id: 'students', label: 'Basis Data Santri', icon: Users, roles: ['admin'] },
  { id: 'operators', label: 'Manajemen Petugas', icon: UserCheck, roles: ['admin'] },
  { id: 'sync', label: 'Sinkronisasi Server Pusat (SIM)', icon: RefreshCw, roles: ['admin'] },
  { id: 'logs', label: 'Catatan Audit Aktivitas', icon: History, roles: ['admin'] },
];

export const RootNavigator: React.FC = () => {
  const { currentUser, loadingInitial, packageCounts, logout } = useAuth();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [printablePkg, setPrintablePkg] = useState<PackageItem | null>(null);

  if (loadingInitial) {
    return (
      <View style={[styles.splash, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={[styles.splashText, { color: colors.textMuted }]}>
          Memuat Sistem POSKETREN NJ...
        </Text>
      </View>
    );
  }

  const role: Role = currentUser?.role || 'petugaspos';
  const allowedTabs = ROLE_ALLOWED_TABS[role] || ['dashboard'];
  const isAllowed = (id: string) => allowedTabs.includes(id);

  const MainTabs = ({ navigation }: any) => {
    const navigateTo = (tabId: string) => {
      if (!isAllowed(tabId)) return;
      if (['dashboard', 'input_reguler', 'validation', 'manifest', 'confiscated'].includes(tabId)) {
        if (tabId === 'confiscated' && role !== 'keamanan') {
          navigation.navigate('confiscated');
          return;
        }
        navigation.navigate('MainTabs', { screen: tabId });
      } else {
        navigation.navigate(tabId);
      }
    };

    return (
      <Tab.Navigator
        screenOptions={({ route }) => ({
          header: () => (
            <HeaderBar
              title={SCREEN_TITLES[route.name] || 'POSKETREN NJ'}
              onOpenDrawer={() => setDrawerOpen(true)}
            />
          ),
          tabBarStyle: {
            backgroundColor: colors.surface,
            borderTopColor: colors.border,
            height: 60 + insets.bottom,
            paddingBottom: Math.max(insets.bottom, 6),
            paddingTop: 6,
          },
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
          {() => (
            <DashboardScreen
              onNavigateTab={navigateTo}
              onOpenLabelPrint={setPrintablePkg}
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
            {() => <PaketMasukRegulerScreen onOpenLabelPrint={setPrintablePkg} />}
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
          {() => <ValidationScreen onOpenLabelPrint={setPrintablePkg} />}
        </Tab.Screen>

        <Tab.Screen
          name="manifest"
          options={{
            title: 'Manifest',
            tabBarIcon: ({ color, size }) => <FileSpreadsheet size={size} color={color} />,
          }}
        >
          {() => (
            <ManifestScreen
              onOpenLabelPrint={setPrintablePkg}
              onNavigateTab={navigateTo}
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
              setDrawerOpen(true);
            },
          }}
        >
          {() => null}
        </Tab.Screen>
      </Tab.Navigator>
    );
  };

  const navRef = React.createRef<any>();

  const navigateFromDrawer = (screenId: string) => {
    setDrawerOpen(false);
    if (!isAllowed(screenId) || !navRef.current) return;
    if (screenId === 'confiscated' && role === 'keamanan') {
      navRef.current.navigate('MainTabs', { screen: 'confiscated' });
    } else {
      navRef.current.navigate(screenId);
    }
  };

  return (
    <NavigationContainer ref={navRef}>
      {!currentUser ? (
        <Stack.Navigator screenOptions={{ headerShown: false }}>
          <Stack.Screen name="Login" component={LoginScreen} />
        </Stack.Navigator>
      ) : (
        <>
          <Stack.Navigator
            screenOptions={({ route }) => ({
              header: () => (
                <HeaderBar
                  title={SCREEN_TITLES[route.name] || 'POSKETREN NJ'}
                  onOpenDrawer={() => setDrawerOpen(true)}
                />
              ),
            })}
          >
            <Stack.Screen
              name="MainTabs"
              component={MainTabs}
              options={{ headerShown: false }}
            />
            <Stack.Screen name="input_jastip">
              {() =>
                isAllowed('input_jastip') ? (
                  <PaketMasukJastipScreen onOpenLabelPrint={setPrintablePkg} />
                ) : (
                  <AccessDeniedScreen moduleName="Layanan Jastip" />
                )
              }
            </Stack.Screen>
            <Stack.Screen name="confiscated">
              {() =>
                isAllowed('confiscated') ? (
                  <ConfiscatedScreen />
                ) : (
                  <AccessDeniedScreen moduleName="Log Penyitaan" />
                )
              }
            </Stack.Screen>
            <Stack.Screen name="rts">
              {() =>
                isAllowed('rts') ? (
                  <RtsScreen />
                ) : (
                  <AccessDeniedScreen moduleName="Protokol RTS" />
                )
              }
            </Stack.Screen>
            <Stack.Screen name="students">
              {() =>
                isAllowed('students') ? (
                  <StudentsScreen />
                ) : (
                  <AccessDeniedScreen moduleName="Basis Data Santri" />
                )
              }
            </Stack.Screen>
            <Stack.Screen name="operators">
              {() =>
                isAllowed('operators') ? (
                  <OperatorsScreen />
                ) : (
                  <AccessDeniedScreen moduleName="Manajemen Petugas" />
                )
              }
            </Stack.Screen>
            <Stack.Screen name="sync">
              {() =>
                isAllowed('sync') ? (
                  <ApiConfigScreen />
                ) : (
                  <AccessDeniedScreen moduleName="Sinkronisasi API" />
                )
              }
            </Stack.Screen>
            <Stack.Screen name="logs">
              {() =>
                isAllowed('logs') ? (
                  <ActivityLogsScreen />
                ) : (
                  <AccessDeniedScreen moduleName="Catatan Aktivitas" />
                )
              }
            </Stack.Screen>
          </Stack.Navigator>

          {/* Native Slide Menu Modal */}
          <Modal
            visible={drawerOpen}
            transparent
            animationType="fade"
            onRequestClose={() => setDrawerOpen(false)}
          >
            <View style={styles.drawerOverlay}>
              <Pressable style={styles.drawerBackdrop} onPress={() => setDrawerOpen(false)} />
              <View
                style={[
                  styles.drawerSheet,
                  {
                    backgroundColor: colors.surface,
                    paddingTop: insets.top + 14,
                    paddingBottom: Math.max(insets.bottom, 16),
                  },
                ]}
              >
                <View style={[styles.drawerHeader, { borderBottomColor: colors.border }]}>
                  <View>
                    <Text style={[styles.drawerTitle, { color: colors.text }]}>Menu & Master Data</Text>
                    <Text style={[styles.drawerSub, { color: colors.textMuted }]}>POSKETREN Nurul Jadid</Text>
                  </View>
                  <Pressable
                    onPress={() => setDrawerOpen(false)}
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
                      @{currentUser.username} • {currentUser.role}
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

                <ScrollView style={styles.drawerList} contentContainerStyle={{ gap: 6 }}>
                  {DRAWER_ITEMS.filter((item) => item.roles.includes(role)).map((item) => {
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
                </ScrollView>

                <Pressable
                  onPress={() => {
                    setDrawerOpen(false);
                    logout();
                  }}
                  style={[styles.logoutBtn, { backgroundColor: colors.dangerSoft, borderColor: colors.danger }]}
                >
                  <LogOut size={16} color={colors.danger} />
                  <Text style={[styles.logoutText, { color: colors.danger }]}>Keluar Akun Petugas</Text>
                </Pressable>
              </View>
            </View>
          </Modal>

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
  },
  drawerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  drawerTitle: { fontSize: 15, fontWeight: '900' },
  drawerSub: { fontSize: 11 },
  closeBtn: {
    width: 44,
    height: 44,
    borderRadius: RADIUS.full,
    alignItems: 'center',
    justifyContent: 'center',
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
  drawerItem: {
    minHeight: 48,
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
    minHeight: 48,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  logoutText: { fontSize: 13, fontWeight: '800' },
});
