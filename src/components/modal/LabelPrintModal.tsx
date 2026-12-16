import React, { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import QRCode from 'react-native-qrcode-svg';
import { Printer, Scissors, Share2 } from 'lucide-react-native';
import { PackageItem } from '../../types';
import { useTheme } from '../../context/ThemeContext';
import { useToast } from '../../context/ToastContext';
import { BottomSheet } from '../ui/BottomSheet';
import { RADIUS } from '../../constants/theme';
import { isKeluargaPengasuh } from '../../utils/pengasuh';

export type PaperPreset = 'td110d' | 'a6';

interface LabelPrintModalProps {
  isOpen: boolean;
  onClose: () => void;
  pkg: PackageItem | null;
}

const escapeHtml = (unsafe: string): string =>
  String(unsafe ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');

export const LabelPrintModal: React.FC<LabelPrintModalProps> = ({
  isOpen,
  onClose,
  pkg,
}) => {
  const { colors } = useTheme();
  const { showToast } = useToast();
  const [paperPreset, setPaperPreset] = useState<PaperPreset>('td110d');
  const [printing, setPrinting] = useState(false);

  if (!pkg) return null;

  const recipientName = (pkg.recipientName || 'Santri').toUpperCase();
  const pengasuhOrAnonim = isKeluargaPengasuh(pkg) || pkg.recipientId === 'ANONIM';
  const asrama = pengasuhOrAnonim ? '-' : pkg.asrama || '-';
  const wilayah = pengasuhOrAnonim ? 'Keluarga Pengasuh' : pkg.wilayah || 'Pos Paket';
  const resi = pkg.trackingNumber || pkg.id;
  const dateStr = pkg.dateReceived || new Date().toISOString().slice(0, 10);

  const buildPrintHtml = () => {
    const isTD = paperPreset === 'td110d';
    const pageW = isTD ? '100mm' : '105mm';
    const pageH = isTD ? '150mm' : '148mm';
    return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<style>
  @page { size: ${pageW} ${pageH}; margin: 0; }
  body { margin: 0; padding: 4mm; font-family: sans-serif; color: #000; background: #fff; font-weight: 400; }
  .box { border: 1px solid #000; border-radius: 3px; padding: 3.5mm; margin-bottom: 3mm; }
  .hdr { display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #000; padding-bottom: 2mm; margin-bottom: 2mm; }
  .title { font-weight: 400; font-size: 10.5pt; }
  .sub { font-size: 7.5pt; font-weight: 400; }
  .badge { font-size: 7.5pt; font-weight: 400; border: 1px solid #000; padding: 1px 4px; }
  .name { font-size: 12pt; font-weight: 700; margin-bottom: 1.5mm; }
  .line { font-size: 8.5pt; font-weight: 400; margin-bottom: 1mm; }
  .cut { text-align: center; font-size: 7.5pt; font-weight: 400; border-top: 1px dashed #000; margin: 2.5mm 0; padding-top: 1mm; }
</style>
</head>
<body>
  <div class="box">
    <div class="hdr">
      <div><div class="title">Paket In</div><div class="sub">Pondok Pesantren Nurul Jadid</div></div>
      <div class="badge">PENERIMA</div>
    </div>
    <div class="name">${escapeHtml(recipientName)}</div>
    <div class="line">Asrama: ${escapeHtml(asrama)} | Wilayah: ${escapeHtml(wilayah)}</div>
    <div class="line">Masuk: ${escapeHtml(dateStr)}${pkg.arrivalTime ? ' • ' + escapeHtml(pkg.arrivalTime) : ''}</div>
    <div class="line">Kurir / Resi: ${escapeHtml(pkg.courier)} (${escapeHtml(resi)})</div>
    <div class="line">ID Pos: ${escapeHtml(pkg.id)}</div>
  </div>
  <div class="cut">--- GUNTING DI SINI (ARSIP LOKET) ---</div>
  <div class="box">
    <div class="hdr">
      <div><div class="title">Paket In</div><div class="sub">Arsip Serah Terima Santri</div></div>
      <div class="badge">ARSIP POS</div>
    </div>
    <div class="name">${escapeHtml(recipientName)}</div>
    <div class="line">Wilayah: ${escapeHtml(wilayah)} (${escapeHtml(asrama)})</div>
    <div class="line">ID / Resi: ${escapeHtml(pkg.id)} / ${escapeHtml(resi)}</div>
    <div class="line" style="margin-top:4mm;">TTD Santri: ________________   Paraf: _________</div>
  </div>
</body>
</html>`;
  };

  const handleNativePrint = async () => {
    setPrinting(true);
    try {
      await Print.printAsync({ html: buildPrintHtml() });
    } catch (err: any) {
      showToast(err?.message || 'Gagal membuka dialog cetak sistem', 'error');
    } finally {
      setPrinting(false);
    }
  };

  const handleSharePdf = async () => {
    setPrinting(true);
    try {
      const { uri } = await Print.printToFileAsync({ html: buildPrintHtml() });
      const canShare = await Sharing.isAvailableAsync();
      if (canShare) {
        await Sharing.shareAsync(uri, {
          mimeType: 'application/pdf',
          dialogTitle: `Label_${pkg.id}.pdf`,
        });
      } else {
        showToast('Fitur berbagi PDF tidak tersedia di perangkat ini', 'warning');
      }
    } catch (err: any) {
      showToast(err?.message || 'Gagal membuat PDF label', 'error');
    } finally {
      setPrinting(false);
    }
  };

  return (
    <BottomSheet isOpen={isOpen} onClose={onClose} title="Cetak Label Resi Thermal">
      <View style={styles.wrap}>
        {/* Preset Selector */}
        <View style={styles.presetRow}>
          {[
            { id: 'td110d' as const, label: 'Blueprint TD110D (100x150)' },
            { id: 'a6' as const, label: 'Kertas Standar A6' },
          ].map((preset) => {
            const active = paperPreset === preset.id;
            return (
              <Pressable
                key={preset.id}
                onPress={() => setPaperPreset(preset.id)}
                style={[
                  styles.presetBtn,
                  {
                    backgroundColor: active ? colors.primarySoft : colors.surfaceSecondary,
                    borderColor: active ? colors.primary : colors.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.presetText,
                    { color: active ? colors.primary : colors.textSecondary },
                  ]}
                  numberOfLines={1}
                >
                  {preset.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* Native Preview (Clean Black & White) */}
        <View style={[styles.previewCard, { borderColor: '#000000', backgroundColor: '#ffffff' }]}>
          <View style={[styles.labelBox, { borderColor: '#000000', backgroundColor: '#ffffff' }]}>
            <View style={[styles.labelHdr, { borderBottomColor: '#000000' }]}>
              <View>
                <Text style={[styles.brand, { color: '#000000' }]}>Paket In</Text>
                <Text style={[styles.brandSub, { color: '#000000' }]}>Paiton Probolinggo</Text>
              </View>
              <View style={[styles.copyPill, { borderColor: '#000000' }]}>
                <Text style={[styles.copyPillText, { color: '#000000' }]}>PENERIMA</Text>
              </View>
            </View>
            <View style={styles.previewBody}>
              <View style={styles.previewInfo}>
                <Text style={[styles.previewName, { color: '#000000' }]} numberOfLines={2}>
                  {recipientName}
                </Text>
                <Text style={[styles.previewMeta, { color: '#000000' }]}>
                  {wilayah} • {asrama}
                </Text>
                <Text style={[styles.previewMeta, { color: '#000000' }]}>
                  {pkg.courier} ({resi})
                </Text>
                <Text style={[styles.rackLine, { color: '#000000' }]}>
                  ID: {pkg.id}
                </Text>
              </View>
              <View style={styles.qrBox}>
                <QRCode value={pkg.id || resi} size={64} backgroundColor="#ffffff" color="#000000" />
              </View>
            </View>
          </View>

          <View style={styles.cutRow}>
            <Scissors size={13} color="#000000" />
            <Text style={[styles.cutText, { color: '#000000' }]}>Potongan Arsip Loket</Text>
          </View>
        </View>

        {/* Action Buttons */}
        <View style={styles.btnRow}>
          <Pressable
            onPress={handleNativePrint}
            disabled={printing}
            style={[styles.actionBtn, { backgroundColor: colors.primary }]}
          >
            {printing ? (
              <ActivityIndicator size="small" color="#ffffff" />
            ) : (
              <Printer size={16} color="#ffffff" />
            )}
            <Text style={styles.actionText}>Cetak Sistem</Text>
          </Pressable>

          <Pressable
            onPress={handleSharePdf}
            disabled={printing}
            style={[styles.actionBtn, { backgroundColor: colors.success }]}
          >
            <Share2 size={16} color="#ffffff" />
            <Text style={styles.actionText}>Bagikan PDF</Text>
          </Pressable>
        </View>
      </View>
    </BottomSheet>
  );
};

const styles = StyleSheet.create({
  wrap: { gap: 14 },
  presetRow: { flexDirection: 'row', gap: 8 },
  presetBtn: {
    flex: 1,
    minHeight: 44,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  presetText: { fontSize: 11, fontWeight: '700' },
  previewCard: {
    padding: 12,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderStyle: 'dashed',
    gap: 10,
  },
  labelBox: {
    padding: 12,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    gap: 8,
  },
  labelHdr: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: 6,
    borderBottomWidth: 1,
  },
  brand: { fontSize: 11, fontWeight: '400' },
  brandSub: { fontSize: 9, fontWeight: '400' },
  copyPill: { borderWidth: 1, paddingHorizontal: 5, paddingVertical: 2, borderRadius: 3 },
  copyPillText: { fontSize: 8, fontWeight: '400' },
  previewBody: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  previewInfo: { flex: 1, gap: 2 },
  previewName: { fontSize: 13, fontWeight: '700' },
  previewMeta: { fontSize: 11, fontWeight: '400' },
  rackLine: { fontSize: 11, fontWeight: '400', marginTop: 2 },
  qrBox: { padding: 4, backgroundColor: '#ffffff', borderRadius: 4 },
  cutRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  cutText: { fontSize: 11, fontWeight: '400' },
  btnRow: { flexDirection: 'row', gap: 10 },
  actionBtn: {
    flex: 1,
    minHeight: 48,
    borderRadius: RADIUS.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  actionText: { color: '#ffffff', fontSize: 13, fontWeight: '800' },
});
