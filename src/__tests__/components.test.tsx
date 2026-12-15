import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';
import { ThemeProvider } from '../context/ThemeContext';
import { ToastProvider } from '../context/ToastContext';
import { PackageCard } from '../components/ui/PackageCard';
import { LoginScreen } from '../screens/LoginScreen';
import { PackageItem } from '../types';

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn().mockResolvedValue(null),
  setItem: jest.fn().mockResolvedValue(undefined),
  removeItem: jest.fn().mockResolvedValue(undefined),
}));

jest.mock('expo-secure-store', () => ({
  WHEN_UNLOCKED: 1,
  getItemAsync: jest.fn().mockResolvedValue(null),
  setItemAsync: jest.fn().mockResolvedValue(undefined),
  deleteItemAsync: jest.fn().mockResolvedValue(undefined),
}));

jest.mock('react-native-safe-area-context', () => ({
  SafeAreaProvider: ({ children }: any) => children,
  useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
}));

jest.mock('lucide-react-native', () => {
  const mockReact = jest.requireActual('react');
  const { View } = jest.requireActual('react-native');
  return new Proxy(
    {},
    {
      get: (_target, prop) => {
        if (prop === '__esModule') return true;
        return (props: any) => mockReact.createElement(View, props);
      },
    }
  );
});

const samplePackage: PackageItem = {
  id: 'PKG-20261212-AB12CD34',
  trackingNumber: 'JT9988776655',
  courier: 'J&T Express',
  recipientId: 'PENGASUH',
  recipientName: '[Keluarga Pengasuh] KH. Ahmad',
  wilayah: 'Kediaman Pengasuh / Dzurriyah',
  daerah: 'Dalem Kasepuhan',
  type: 'jastip',
  status: 'diterima_petugas',
  dateReceived: '2026-12-12',
  kondisi: 'baik',
  rackLocation: 'Rak Utama',
};

describe('PackageCard Native Component', () => {
  it('renders recipient, tracking, Dalem & Jastip badges and fires action handlers', async () => {
    const onAction = jest.fn();
    const onPrint = jest.fn();

    const { getByText, getByLabelText } = await render(
      <ThemeProvider>
        <PackageCard
          pkg={samplePackage}
          actionLabel="Validasi"
          onAction={onAction}
          onPrint={onPrint}
        />
      </ThemeProvider>
    );

    expect(getByText('[Keluarga Pengasuh] KH. Ahmad')).toBeTruthy();
    expect(getByText(/JT9988776655/)).toBeTruthy();
    expect(getByText('Dalem')).toBeTruthy();
    expect(getByText('Jastip')).toBeTruthy();

    await fireEvent.press(getByText('Validasi'));
    expect(onAction).toHaveBeenCalledWith(samplePackage);

    await fireEvent.press(getByLabelText('Cetak label thermal'));
    expect(onPrint).toHaveBeenCalledWith(samplePackage);
  });
});

describe('LoginScreen Native Component', () => {
  it('shows validation message when submitting empty credentials', async () => {
    const { getByText } = await render(
      <ThemeProvider>
        <ToastProvider>
          <LoginScreen />
        </ToastProvider>
      </ThemeProvider>
    );

    await fireEvent.press(getByText('Masuk Sistem'));
    expect(getByText('Username dan kata sandi wajib diisi.')).toBeTruthy();
  }, 15000);
});
