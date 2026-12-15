import React, { useEffect, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { CameraView, useCameraPermissions, BarcodeScanningResult } from 'expo-camera';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  AlertCircle,
  Camera,
  Flashlight,
  Keyboard,
  RefreshCw,
  SwitchCamera,
  X,
} from 'lucide-react-native';
import { extractCleanTrackingNumber } from '../../utils/barcodeParser';
import { RADIUS, SPACING } from '../../constants/theme';

interface CameraScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onScanSuccess: (decodedText: string) => void;
  title?: string;
  instructions?: string;
  continuous?: boolean;
}

export const CameraScannerModal: React.FC<CameraScannerModalProps> = ({
  isOpen,
  onClose,
  onScanSuccess,
  title = 'Pindai Barcode / QR Resi',
  instructions = 'Arahkan kamera ke barcode resi atau QR Code paket',
  continuous = false,
}) => {
  const [permission, requestPermission] = useCameraPermissions();
  const [facing, setFacing] = useState<'back' | 'front'>('back');
  const [torch, setTorch] = useState(false);
  const [showManual, setShowManual] = useState(false);
  const [manualCode, setManualCode] = useState('');
  const [lastScanned, setLastScanned] = useState<string | null>(null);
  const scanLockRef = useRef(false);
  const cooldownTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const insets = useSafeAreaInsets();

  useEffect(() => {
    if (isOpen) {
      scanLockRef.current = false;
      if (!permission?.granted) {
        requestPermission().catch(() => {});
      }
    } else if (cooldownTimerRef.current) {
      clearTimeout(cooldownTimerRef.current);
      cooldownTimerRef.current = null;
    }
  }, [isOpen, permission?.granted, requestPermission]);

  const handleClose = () => {
    setTorch(false);
    setLastScanned(null);
    setManualCode('');
    setShowManual(false);
    onClose();
  };

  useEffect(() => {
    return () => {
      if (cooldownTimerRef.current) {
        clearTimeout(cooldownTimerRef.current);
      }
    };
  }, []);

  const handleBarcodeScanned = (result: BarcodeScanningResult) => {
    if (scanLockRef.current || !result?.data) return;
    const clean = extractCleanTrackingNumber(result.data);
    if (!clean) return;

    scanLockRef.current = true;
    setLastScanned(clean);
    onScanSuccess(clean);

    if (continuous) {
      // Prevent duplicate rapid frame fires on the same barcode
      cooldownTimerRef.current = setTimeout(() => {
        scanLockRef.current = false;
      }, 1500);
    } else {
      handleClose();
    }
  };

  const handleManualSubmit = () => {
    const clean = extractCleanTrackingNumber(manualCode);
    if (!clean) return;
    onScanSuccess(clean);
    setManualCode('');
    if (!continuous) {
      handleClose();
    }
  };

  const permissionDenied = permission && !permission.granted;

  return (
    <Modal
      visible={isOpen}
      animationType="slide"
      onRequestClose={handleClose}
      statusBarTranslucent
    >
      <KeyboardAvoidingView
        style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom }]}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        {/* Top Bar */}
        <View style={styles.topBar}>
          <View style={styles.titleBlock}>
            <Text style={styles.title} numberOfLines={1}>
              {title}
            </Text>
            <Text style={styles.subtitle} numberOfLines={2}>
              {instructions}
            </Text>
          </View>
          <Pressable
            onPress={handleClose}
            style={styles.closeBtn}
            accessibilityLabel="Tutup Scanner"
          >
            <X size={20} color="#ffffff" />
          </Pressable>
        </View>

        {/* Camera Viewport or Manual Input */}
        <View style={styles.viewportWrap}>
          {showManual ? (
            <View style={styles.manualCard}>
              <Keyboard size={28} color="#60a5fa" />
              <Text style={styles.manualTitle}>Input Resi Manual</Text>
              <Text style={styles.manualDesc}>
                Ketik atau tempel nomor resi jika kamera tidak dapat membaca label yang rusak.
              </Text>
              <TextInput
                value={manualCode}
                onChangeText={setManualCode}
                placeholder="Contoh: JT9812739121ID"
                placeholderTextColor="#94a3b8"
                autoCapitalize="characters"
                autoFocus
                returnKeyType="done"
                onSubmitEditing={handleManualSubmit}
                style={styles.manualInput}
              />
              <Pressable
                onPress={handleManualSubmit}
                style={[styles.primaryBtn, !manualCode.trim() && styles.disabledBtn]}
                disabled={!manualCode.trim()}
              >
                <Text style={styles.primaryBtnText}>Gunakan Kode Resi</Text>
              </Pressable>
            </View>
          ) : permissionDenied ? (
            <View style={styles.permissionBox}>
              <AlertCircle size={36} color="#f87171" />
              <Text style={styles.permTitle}>Izin Kamera Dibutuhkan</Text>
              <Text style={styles.permDesc}>
                Berikan izin akses kamera untuk memindai barcode & QR resi secara langsung, atau gunakan input manual.
              </Text>
              <Pressable onPress={() => requestPermission()} style={styles.primaryBtn}>
                <RefreshCw size={16} color="#ffffff" />
                <Text style={styles.primaryBtnText}>Izinkan Kamera</Text>
              </Pressable>
            </View>
          ) : (
            <View style={styles.cameraContainer}>
              <CameraView
                style={StyleSheet.absoluteFill}
                facing={facing}
                enableTorch={torch}
                barcodeScannerSettings={{
                  barcodeTypes: [
                    'qr',
                    'code128',
                    'code39',
                    'code93',
                    'ean13',
                    'ean8',
                    'codabar',
                    'itf14',
                    'pdf417',
                  ],
                }}
                onBarcodeScanned={handleBarcodeScanned}
              />
              {/* Active Scan Frame Overlay */}
              <View pointerEvents="none" style={styles.overlayFrame}>
                <View style={styles.reticle}>
                  <View style={[styles.corner, styles.tl]} />
                  <View style={[styles.corner, styles.tr]} />
                  <View style={[styles.corner, styles.bl]} />
                  <View style={[styles.corner, styles.br]} />
                </View>
                <View style={styles.activePill}>
                  <Camera size={13} color="#34d399" />
                  <Text style={styles.activePillText}>
                    {lastScanned ? `Terbaca: ${lastScanned}` : 'Kamera Aktif • Arahkan ke Barcode/QR'}
                  </Text>
                </View>
              </View>
            </View>
          )}
        </View>

        {/* Bottom Controls */}
        <View style={styles.controlsBar}>
          <Pressable
            onPress={() => setTorch((v) => !v)}
            style={[styles.ctrlBtn, torch && styles.ctrlBtnActive]}
            disabled={showManual || !!permissionDenied}
          >
            <Flashlight size={18} color="#ffffff" />
            <Text style={styles.ctrlText}>{torch ? 'Senter On' : 'Senter'}</Text>
          </Pressable>

          <Pressable
            onPress={() => setFacing((f) => (f === 'back' ? 'front' : 'back'))}
            style={styles.ctrlBtn}
            disabled={showManual || !!permissionDenied}
          >
            <SwitchCamera size={18} color="#ffffff" />
            <Text style={styles.ctrlText}>Balik</Text>
          </Pressable>

          <Pressable
            onPress={() => setShowManual((v) => !v)}
            style={[styles.ctrlBtn, showManual && styles.ctrlBtnActive]}
          >
            <Keyboard size={18} color="#ffffff" />
            <Text style={styles.ctrlText}>{showManual ? 'Kamera' : 'Manual'}</Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#020617',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    gap: 12,
  },
  titleBlock: {
    flex: 1,
  },
  title: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '800',
  },
  subtitle: {
    color: '#94a3b8',
    fontSize: 12,
    marginTop: 2,
  },
  closeBtn: {
    width: 44,
    height: 44,
    borderRadius: RADIUS.full,
    backgroundColor: '#1e293b',
    alignItems: 'center',
    justifyContent: 'center',
  },
  viewportWrap: {
    flex: 1,
    marginHorizontal: SPACING.lg,
    borderRadius: RADIUS.xxl,
    overflow: 'hidden',
    backgroundColor: '#0f172a',
    justifyContent: 'center',
  },
  cameraContainer: {
    flex: 1,
  },
  overlayFrame: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 20,
  },
  reticle: {
    width: 240,
    height: 240,
    position: 'relative',
  },
  corner: {
    position: 'absolute',
    width: 32,
    height: 32,
    borderColor: '#3b82f6',
  },
  tl: { top: 0, left: 0, borderTopWidth: 4, borderLeftWidth: 4, borderTopLeftRadius: 12 },
  tr: { top: 0, right: 0, borderTopWidth: 4, borderRightWidth: 4, borderTopRightRadius: 12 },
  bl: { bottom: 0, left: 0, borderBottomWidth: 4, borderLeftWidth: 4, borderBottomLeftRadius: 12 },
  br: { bottom: 0, right: 0, borderBottomWidth: 4, borderRightWidth: 4, borderBottomRightRadius: 12 },
  activePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(15, 23, 42, 0.85)',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: RADIUS.full,
  },
  activePillText: {
    color: '#e2e8f0',
    fontSize: 12,
    fontWeight: '700',
  },
  permissionBox: {
    padding: 24,
    alignItems: 'center',
    gap: 12,
  },
  permTitle: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '800',
  },
  permDesc: {
    color: '#94a3b8',
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
  },
  manualCard: {
    padding: 24,
    alignItems: 'center',
    gap: 12,
  },
  manualTitle: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '800',
  },
  manualDesc: {
    color: '#94a3b8',
    fontSize: 12,
    textAlign: 'center',
  },
  manualInput: {
    width: '100%',
    minHeight: 48,
    backgroundColor: '#1e293b',
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: '#334155',
    paddingHorizontal: 14,
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
  },
  primaryBtn: {
    minHeight: 46,
    paddingHorizontal: 20,
    borderRadius: RADIUS.md,
    backgroundColor: '#2563eb',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    width: '100%',
  },
  disabledBtn: {
    opacity: 0.5,
  },
  primaryBtnText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '800',
  },
  controlsBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-evenly',
    paddingVertical: SPACING.lg,
    paddingHorizontal: SPACING.lg,
    gap: 10,
  },
  ctrlBtn: {
    flex: 1,
    minHeight: 48,
    borderRadius: RADIUS.lg,
    backgroundColor: '#1e293b',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  ctrlBtnActive: {
    backgroundColor: '#2563eb',
  },
  ctrlText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
  },
});
