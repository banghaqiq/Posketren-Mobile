import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  CheckCircle2,
  Crown,
  MapPin,
  Printer,
  User,
  UtensilsCrossed,
} from 'lucide-react-native';
import { PackageItem, PackageStatus } from '../../types';
import { useTheme } from '../../context/ThemeContext';
import { getStatusLabel, isKeluargaPengasuh, formatTitleCase, formatWilayahName } from '../../utils/pengasuh';
import { RADIUS, SPACING } from '../../constants/theme';

interface PackageCardProps {
  pkg: PackageItem;
  onSelect?: (pkg: PackageItem) => void;
  onAction?: (pkg: PackageItem) => void;
  actionLabel?: string;
  actionVariant?: 'primary' | 'success' | 'danger' | 'warning';
  onPrint?: (pkg: PackageItem) => void;
}

export const PackageCard: React.FC<PackageCardProps> = ({
  pkg,
  onSelect,
  onAction,
  actionLabel,
  actionVariant = 'primary',
  onPrint,
}) => {
  const { colors } = useTheme();
  const pengasuh = isKeluargaPengasuh(pkg);

  const getBadgeStyle = (status: PackageStatus) => {
    switch (status) {
      case 'diterima_petugas':
        return { bg: colors.primarySoft, text: colors.primary, border: colors.primary };
      case 'diterima_pengurus':
        return { bg: colors.indigoSoft, text: colors.indigo, border: colors.indigo };
      case 'telah_diantarkan':
      case 'telah_diterima':
        return { bg: colors.successSoft, text: colors.success, border: colors.success };
      case 'disita':
        return { bg: colors.dangerSoft, text: colors.danger, border: colors.danger };
      case 'kadaluarsa':
      case 'dikembalikan':
        return { bg: colors.orangeSoft, text: colors.orange, border: colors.orange };
      default:
        return { bg: colors.surfaceSecondary, text: colors.textSecondary, border: colors.border };
    }
  };

  const getActionBg = () => {
    switch (actionVariant) {
      case 'success':
        return colors.success;
      case 'danger':
        return colors.danger;
      case 'warning':
        return colors.warning;
      default:
        return colors.primary;
    }
  };

  const badge = getBadgeStyle(pkg.status);
  const displayName = formatTitleCase(pkg.recipientName) || 'Penerima';
  const wilayahText = formatWilayahName(pkg.wilayah);
  const daerahText = (pkg.daerah || '').trim();
  const locationText =
    daerahText && daerahText.toLowerCase() !== wilayahText.toLowerCase()
      ? `${wilayahText} • ${daerahText}`
      : wilayahText;

  return (
    <Pressable
      onPress={() => onSelect?.(pkg)}
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: colors.surface,
          borderColor: pengasuh ? colors.warning : colors.border,
          opacity: pressed ? 0.94 : 1,
        },
      ]}
    >
      {/* Header Row */}
      <View style={styles.headerRow}>
        <View style={styles.courierRow}>
          <View style={[styles.courierBadge, { backgroundColor: colors.surfaceSecondary }]}>
            <Text style={[styles.courierText, { color: colors.text }]} numberOfLines={1}>
              {pkg.courier || 'Ekspedisi'}
            </Text>
          </View>
          {pkg.type === 'jastip' && (
            <View style={[styles.typeBadge, { backgroundColor: colors.warningSoft }]}>
              <UtensilsCrossed size={11} color={colors.warning} />
              <Text style={[styles.typeText, { color: colors.warning }]}>Jastip</Text>
            </View>
          )}
          {pengasuh && (
            <View style={[styles.typeBadge, { backgroundColor: colors.warningSoft }]}>
              <Crown size={11} color={colors.warning} />
              <Text style={[styles.typeText, { color: colors.warning }]}>Dalem</Text>
            </View>
          )}
        </View>
        <View style={[styles.statusBadge, { backgroundColor: badge.bg, borderColor: badge.border }]}>
          <Text style={[styles.statusText, { color: badge.text }]} numberOfLines={1}>
            {getStatusLabel(pkg.status)}
          </Text>
        </View>
      </View>

      {/* Recipient & Tracking */}
      <View style={styles.infoBlock}>
        <View style={styles.rowIcon}>
          <User size={15} color={colors.primary} />
          <Text style={[styles.recipientName, { color: colors.text }]} numberOfLines={1}>
            {displayName}
          </Text>
        </View>
        <Text
          style={[styles.resiText, { color: colors.textMuted }]}
          numberOfLines={1}
          ellipsizeMode="middle"
        >
          Resi: {pkg.trackingNumber} • ID: {pkg.id}
        </Text>
        <View style={styles.rowIcon}>
          <MapPin size={13} color={colors.textMuted} />
          <Text style={[styles.metaText, { color: colors.textSecondary }]} numberOfLines={1}>
            {locationText}
          </Text>
        </View>
      </View>

      {/* Footer Actions */}
      {(onAction || onPrint) && (
        <View style={[styles.footerRow, { borderTopColor: colors.border }]}>
          <View style={styles.actionRow}>
            {onPrint && (
              <Pressable
                onPress={() => onPrint(pkg)}
                style={[
                  styles.printBtn,
                  { backgroundColor: colors.surfaceSecondary, borderColor: colors.border },
                ]}
                accessibilityLabel="Cetak label thermal"
              >
                <Printer size={15} color={colors.textSecondary} />
              </Pressable>
            )}
            {onAction && actionLabel && (
              <Pressable
                onPress={() => onAction(pkg)}
                style={[styles.actionBtn, { backgroundColor: getActionBg() }]}
              >
                <CheckCircle2 size={14} color="#ffffff" />
                <Text style={styles.actionBtnText}>{actionLabel}</Text>
              </Pressable>
            )}
          </View>
        </View>
      )}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    padding: SPACING.lg,
    marginBottom: SPACING.md,
    gap: 10,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  courierRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 1,
  },
  courierBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  courierText: {
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  typeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
  },
  typeText: {
    fontSize: 10,
    fontWeight: '700',
  },
  statusBadge: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: RADIUS.full,
    borderWidth: 1,
  },
  statusText: {
    fontSize: 10,
    fontWeight: '800',
  },
  infoBlock: {
    gap: 4,
  },
  rowIcon: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  recipientName: {
    fontSize: 15,
    fontWeight: '800',
    flex: 1,
  },
  resiText: {
    fontSize: 12,
    fontWeight: '600',
  },
  metaText: {
    fontSize: 12,
    flex: 1,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingTop: 10,
    borderTopWidth: 1,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  printBtn: {
    minWidth: 44,
    minHeight: 44,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionBtn: {
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: RADIUS.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  actionBtnText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '800',
  },
});
