import React, { useEffect, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import {
  CheckCircle2,
  Crown,
  MapPin,
  Package,
  Printer,
  ShieldAlert,
  User,
} from 'lucide-react-native';
import { PackageItem } from '../../types';
import { useTheme } from '../../context/ThemeContext';
import { BottomSheet } from '../ui/BottomSheet';
import { getStatusLabel, isKeluargaPengasuh } from '../../utils/pengasuh';
import { RADIUS } from '../../constants/theme';
import { packagesApi } from '../../services/api';
import { secureStorage } from '../../storage/secureStorage';

interface PackageDetailModalProps {
  pkg: PackageItem | null;
  isOpen: boolean;
  onClose: () => void;
  onValidate?: (pkg: PackageItem) => void;
  onPrint?: (pkg: PackageItem) => void;
}

const InfoRow: React.FC<{
  label: string;
  value?: string | null;
  labelColor: string;
  valueColor: string;
  borderColor: string;
}> = ({ label, value, labelColor, valueColor, borderColor }) => (
  <View style={[styles.infoRow, { borderBottomColor: borderColor }]}>
    <Text style={[styles.infoLabel, { color: labelColor }]}>{label}</Text>
    <Text style={[styles.infoValue, { color: valueColor }]}>{value || '-'}</Text>
  </View>
);

export const PackageDetailModal: React.FC<PackageDetailModalProps> = ({
  pkg,
  isOpen,
  onClose,
  onValidate,
  onPrint,
}) => {
  const { colors } = useTheme();
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [failedPkgId, setFailedPkgId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    if (isOpen && pkg) {
      secureStorage
        .getToken()
        .then((tok) => {
          if (active) setAuthToken(tok);
        })
        .catch(() => {});
    }
    return () => {
      active = false;
    };
  }, [isOpen, pkg]);

  if (!pkg) return null;

  const pengasuh = isKeluargaPengasuh(pkg);
  const proofError = failedPkgId === pkg.id;

  return (
    <BottomSheet
      isOpen={isOpen}
      onClose={onClose}
      title="Rincian Informasi Paket"
      subtitle={`ID: ${pkg.id}`}
    >
      <View style={styles.wrap}>
        {pengasuh && (
          <View style={[styles.crownBanner, { backgroundColor: colors.warningSoft, borderColor: colors.warning }]}>
            <Crown size={18} color={colors.warning} />
            <Text style={[styles.crownText, { color: colors.warning }]}>
              Prioritas Dalem Kasepuhan — Wajib Foto Bukti Saat Penyerahan
            </Text>
          </View>
        )}

        <View style={[styles.card, { backgroundColor: colors.surfaceSecondary, borderColor: colors.border }]}>
          <View style={styles.cardTop}>
            <View style={styles.iconRow}>
              <Package size={18} color={colors.primary} />
              <Text style={[styles.resi, { color: colors.text }]}>{pkg.trackingNumber}</Text>
            </View>
            <View style={[styles.statusPill, { backgroundColor: colors.primarySoft }]}>
              <Text style={[styles.statusText, { color: colors.primary }]}>
                {getStatusLabel(pkg.status)}
              </Text>
            </View>
          </View>
          <View style={styles.iconRow}>
            <User size={15} color={colors.textMuted} />
            <Text style={[styles.name, { color: colors.text }]}>{pkg.recipientName}</Text>
          </View>
          <View style={styles.iconRow}>
            <MapPin size={14} color={colors.textMuted} />
            <Text style={[styles.sub, { color: colors.textSecondary }]}>
              {pkg.wilayah} • {pkg.daerah}
            </Text>
          </View>
        </View>

        <View style={styles.detailsList}>
          <InfoRow label="Kurir / Ekspedisi" value={pkg.courier} labelColor={colors.textMuted} valueColor={colors.text} borderColor={colors.border} />
          <InfoRow label="NIUP / ID Penerima" value={pkg.recipientId} labelColor={colors.textMuted} valueColor={colors.text} borderColor={colors.border} />
          <InfoRow label="Asrama" value={pkg.asrama || '-'} labelColor={colors.textMuted} valueColor={colors.text} borderColor={colors.border} />
          <InfoRow label="Jenis Layanan" value={pkg.type === 'jastip' ? 'Jastip (24 Jam)' : 'Reguler'} labelColor={colors.textMuted} valueColor={colors.text} borderColor={colors.border} />
          <InfoRow label="Tanggal & Jam Masuk" value={`${pkg.dateReceived}${pkg.arrivalTime ? ` (${pkg.arrivalTime})` : ''}`} labelColor={colors.textMuted} valueColor={colors.text} borderColor={colors.border} />
          <InfoRow label="Lokasi Rak" value={pkg.rackLocation} labelColor={colors.textMuted} valueColor={colors.text} borderColor={colors.border} />
          <InfoRow label="Kondisi" value={pkg.kondisi === 'rusak' ? 'Rusak' : 'Baik'} labelColor={colors.textMuted} valueColor={colors.text} borderColor={colors.border} />
          {pkg.receiverName ? <InfoRow label="Penerima Akhir" value={pkg.receiverName} labelColor={colors.textMuted} valueColor={colors.text} borderColor={colors.border} /> : null}
          {pkg.receiverTime ? <InfoRow label="Waktu Serah Terima" value={pkg.receiverTime} labelColor={colors.textMuted} valueColor={colors.text} borderColor={colors.border} /> : null}
          {pkg.notes ? <InfoRow label="Catatan" value={pkg.notes} labelColor={colors.textMuted} valueColor={colors.text} borderColor={colors.border} /> : null}
          {pkg.status === 'disita' && (
            <>
              <InfoRow label="Alasan Sitaan" value={pkg.confiscatedReason} labelColor={colors.textMuted} valueColor={colors.text} borderColor={colors.border} />
              <InfoRow label="Petugas Sita" value={pkg.confiscatedBy} labelColor={colors.textMuted} valueColor={colors.text} borderColor={colors.border} />
              <InfoRow label="Catatan Sitaan" value={pkg.confiscatedNotes} labelColor={colors.textMuted} valueColor={colors.text} borderColor={colors.border} />
            </>
          )}
          {pkg.returnTrackingNumber ? (
            <>
              <InfoRow label="Kurir Retur" value={pkg.returnCourier} labelColor={colors.textMuted} valueColor={colors.text} borderColor={colors.border} />
              <InfoRow label="Resi RTS" value={pkg.returnTrackingNumber} labelColor={colors.textMuted} valueColor={colors.text} borderColor={colors.border} />
            </>
          ) : null}
        </View>

        {/* Authenticated Proof Image Preview */}
        {authToken && !proofError && (
          <View style={styles.proofWrap}>
            <Text style={[styles.proofTitle, { color: colors.textMuted }]}>Foto Bukti (jika tersedia)</Text>
            <Image
              key={pkg.id}
              source={{
                uri: packagesApi.getProofUrl(pkg.id),
                headers: { Authorization: `Bearer ${authToken}` },
              }}
              style={[styles.proofImg, { borderColor: colors.border }]}
              resizeMode="cover"
              onError={() => setFailedPkgId(pkg.id)}
            />
          </View>
        )}

        <View style={styles.btnRow}>
          {onPrint && (
            <Pressable
              onPress={() => {
                onClose();
                onPrint(pkg);
              }}
              style={[styles.btn, { backgroundColor: colors.surfaceSecondary, borderColor: colors.border, borderWidth: 1 }]}
            >
              <Printer size={16} color={colors.text} />
              <Text style={[styles.btnTextDark, { color: colors.text }]}>Cetak Label</Text>
            </Pressable>
          )}
          {onValidate &&
            (pkg.status === 'diterima_petugas' || pkg.status === 'diterima_pengurus') && (
              <Pressable
                onPress={() => {
                  onClose();
                  onValidate(pkg);
                }}
                style={[styles.btn, { backgroundColor: colors.success }]}
              >
                <CheckCircle2 size={16} color="#ffffff" />
                <Text style={styles.btnTextLight}>Validasi</Text>
              </Pressable>
            )}
          {pkg.status === 'disita' && (
            <View style={[styles.sitaTag, { backgroundColor: colors.dangerSoft }]}>
              <ShieldAlert size={15} color={colors.danger} />
              <Text style={[styles.sitaTagText, { color: colors.danger }]}>Dalam Pengawasan Keamanan</Text>
            </View>
          )}
        </View>
      </View>
    </BottomSheet>
  );
};

const styles = StyleSheet.create({
  wrap: { gap: 14 },
  crownBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: RADIUS.md,
    borderWidth: 1,
  },
  crownText: { flex: 1, fontSize: 12, fontWeight: '700' },
  card: {
    padding: 14,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    gap: 6,
  },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  iconRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  resi: { fontSize: 14, fontWeight: '900' },
  statusPill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: RADIUS.full },
  statusText: { fontSize: 11, fontWeight: '800' },
  name: { fontSize: 14, fontWeight: '700' },
  sub: { fontSize: 12 },
  detailsList: { gap: 2 },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    gap: 12,
  },
  infoLabel: { fontSize: 12, fontWeight: '600', flex: 1 },
  infoValue: { fontSize: 12, fontWeight: '700', flex: 1.4, textAlign: 'right' },
  proofWrap: { gap: 6 },
  proofTitle: { fontSize: 11, fontWeight: '700', textTransform: 'uppercase' },
  proofImg: { width: '100%', height: 180, borderRadius: RADIUS.md, borderWidth: 1 },
  btnRow: { flexDirection: 'row', gap: 10, marginTop: 4 },
  btn: {
    flex: 1,
    minHeight: 48,
    borderRadius: RADIUS.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  btnTextDark: { fontSize: 13, fontWeight: '800' },
  btnTextLight: { color: '#ffffff', fontSize: 13, fontWeight: '800' },
  sitaTag: {
    flex: 1,
    minHeight: 44,
    borderRadius: RADIUS.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  sitaTagText: { fontSize: 12, fontWeight: '800' },
});
