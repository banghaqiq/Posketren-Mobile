import React, { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
} from 'react-native';
import { Check, ChevronDown } from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';
import { BottomSheet } from './BottomSheet';
import { RADIUS, SPACING } from '../../constants/theme';

export const SectionLabel: React.FC<{ label: string; required?: boolean }> = ({
  label,
  required,
}) => {
  const { colors } = useTheme();
  return (
    <Text style={[styles.label, { color: colors.textSecondary }]}>
      {label}
      {required ? <Text style={{ color: colors.danger }}> *</Text> : null}
    </Text>
  );
};

interface AppInputProps extends TextInputProps {
  label?: string;
  required?: boolean;
  rightElement?: React.ReactNode;
}

export const AppInput: React.FC<AppInputProps> = ({
  label,
  required,
  rightElement,
  style,
  ...props
}) => {
  const { colors } = useTheme();
  return (
    <View style={styles.fieldWrap}>
      {label ? <SectionLabel label={label} required={required} /> : null}
      <View
        style={[
          styles.inputBox,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <TextInput
          placeholderTextColor={colors.textMuted}
          style={[styles.input, { color: colors.text }, style]}
          {...props}
        />
        {rightElement}
      </View>
    </View>
  );
};

export const ChipGroup: React.FC<{
  options: { label: string; value: string }[];
  selected: string;
  onSelect: (val: string) => void;
  wrap?: boolean;
  variant?: 'solid' | 'soft';
}> = ({ options, selected, onSelect, wrap = false, variant = 'soft' }) => {
  const { colors } = useTheme();
  const renderChips = () =>
    options.map((opt) => {
      const active = selected === opt.value;
      const activeBg = variant === 'solid' ? colors.primary : colors.primarySoft;
      const activeBorder = colors.primary;
      const activeText = variant === 'solid' ? '#ffffff' : colors.primary;
      return (
        <Pressable
          key={opt.value}
          onPress={() => onSelect(opt.value)}
          style={[
            styles.chip,
            {
              backgroundColor: active ? activeBg : colors.surface,
              borderColor: active ? activeBorder : colors.border,
            },
          ]}
        >
          <Text
            style={[
              styles.chipText,
              { color: active ? activeText : colors.textSecondary },
            ]}
            numberOfLines={1}
          >
            {opt.label}
          </Text>
        </Pressable>
      );
    });

  if (wrap) {
    return <View style={styles.chipWrap}>{renderChips()}</View>;
  }

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.chipScroll}
    >
      {renderChips()}
    </ScrollView>
  );
};

export const SegmentedControl: React.FC<{
  options: { label: string; value: string }[];
  selected: string;
  onSelect: (val: string) => void;
  disabled?: boolean;
}> = ({ options, selected, onSelect, disabled }) => {
  const { colors } = useTheme();
  return (
    <View
      style={[
        styles.segmentTrack,
        {
          backgroundColor: colors.surfaceSecondary,
          borderColor: colors.border,
          opacity: disabled ? 0.55 : 1,
        },
      ]}
    >
      {options.map((opt) => {
        const active = selected === opt.value;
        return (
          <Pressable
            key={opt.value}
            disabled={disabled}
            onPress={() => onSelect(opt.value)}
            style={[
              styles.segmentBtn,
              active && {
                backgroundColor: colors.surface,
                borderColor: colors.primary,
                borderWidth: 1,
              },
            ]}
          >
            <Text
              style={[
                styles.segmentText,
                { color: active ? colors.primary : colors.textSecondary },
              ]}
              numberOfLines={1}
            >
              {opt.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
};

export interface SelectOption {
  label: string;
  value: string;
}

export const SelectField: React.FC<{
  label?: string;
  required?: boolean;
  placeholder?: string;
  options: SelectOption[];
  selected?: string;
  selectedValues?: string[];
  onSelect?: (val: string) => void;
  onSelectMultiple?: (vals: string[]) => void;
  multiSelect?: boolean;
  disabled?: boolean;
  loading?: boolean;
  error?: string;
  pill?: boolean;
}> = ({
  label,
  required,
  placeholder = 'Pilih opsi...',
  options,
  selected,
  selectedValues = [],
  onSelect,
  onSelectMultiple,
  multiSelect = false,
  disabled = false,
  loading = false,
  error,
  pill = false,
}) => {
  const { colors } = useTheme();
  const [open, setOpen] = useState(false);

  const displayText = (() => {
    if (multiSelect) {
      if (selectedValues.length === 0) return placeholder;
      const labels = options
        .filter((o) => selectedValues.includes(o.value))
        .map((o) => o.label);
      return labels.length > 0 ? labels.join(', ') : selectedValues.join(', ');
    }
    const found = options.find((o) => o.value === selected);
    return found ? found.label : selected || placeholder;
  })();

  const hasValue = multiSelect ? selectedValues.length > 0 : !!selected;

  const toggleMulti = (val: string) => {
    if (!onSelectMultiple) return;
    const next = selectedValues.includes(val)
      ? selectedValues.filter((v) => v !== val)
      : [...selectedValues, val];
    onSelectMultiple(next);
  };

  return (
    <View style={styles.fieldWrap}>
      {label ? <SectionLabel label={label} required={required} /> : null}
      <Pressable
        disabled={disabled || loading}
        onPress={() => setOpen(true)}
        style={({ pressed }) => [
          pill ? styles.selectPill : styles.inputBox,
          {
            backgroundColor: colors.surface,
            borderColor: error ? colors.danger : hasValue ? colors.primary : colors.border,
            opacity: disabled ? 0.55 : pressed ? 0.92 : 1,
          },
        ]}
      >
        <Text
          style={[
            styles.selectText,
            { color: hasValue ? colors.text : colors.textMuted },
          ]}
          numberOfLines={1}
        >
          {loading ? 'Memuat...' : displayText}
        </Text>
        {loading ? (
          <ActivityIndicator size="small" color={colors.primary} />
        ) : (
          <ChevronDown size={16} color={colors.textMuted} />
        )}
      </Pressable>
      {error ? <Text style={[styles.errorText, { color: colors.danger }]}>{error}</Text> : null}

      <BottomSheet
        isOpen={open}
        onClose={() => setOpen(false)}
        title={label || 'Pilih Opsi'}
        subtitle={multiSelect ? 'Pilih satu atau lebih' : undefined}
      >
        <View style={styles.selectList}>
          {options.length === 0 ? (
            <Text style={[styles.emptySelect, { color: colors.textMuted }]}>
              Tidak ada pilihan tersedia.
            </Text>
          ) : (
            options.map((opt) => {
              const active = multiSelect
                ? selectedValues.includes(opt.value)
                : selected === opt.value;
              return (
                <Pressable
                  key={opt.value}
                  onPress={() => {
                    if (multiSelect) {
                      toggleMulti(opt.value);
                    } else {
                      onSelect?.(opt.value);
                      setOpen(false);
                    }
                  }}
                  style={[
                    styles.selectOption,
                    {
                      backgroundColor: active ? colors.primarySoft : colors.surfaceSecondary,
                      borderColor: active ? colors.primary : colors.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.selectOptionText,
                      { color: active ? colors.primary : colors.text },
                    ]}
                  >
                    {opt.label}
                  </Text>
                  {active ? <Check size={16} color={colors.primary} /> : null}
                </Pressable>
              );
            })
          )}
          {multiSelect && (
            <PrimaryButton title="Selesai" onPress={() => setOpen(false)} />
          )}
        </View>
      </BottomSheet>
    </View>
  );
};

export const ConfirmModal: React.FC<{
  isOpen: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}> = ({
  isOpen,
  title,
  message,
  confirmLabel = 'Hapus',
  cancelLabel = 'Batal',
  destructive = true,
  loading = false,
  onConfirm,
  onCancel,
}) => {
  const { colors } = useTheme();
  return (
    <Modal
      visible={isOpen}
      transparent
      animationType="fade"
      onRequestClose={onCancel}
      statusBarTranslucent
    >
      <View style={styles.confirmOverlay}>
        <Pressable style={styles.confirmBackdrop} onPress={loading ? undefined : onCancel} />
        <View
          style={[
            styles.confirmCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.confirmTitle, { color: colors.text }]}>{title}</Text>
          <Text style={[styles.confirmMsg, { color: colors.textSecondary }]}>{message}</Text>
          <View style={styles.confirmBtnRow}>
            <Pressable
              disabled={loading}
              onPress={onCancel}
              style={[
                styles.confirmBtn,
                { backgroundColor: colors.surfaceSecondary, borderColor: colors.border, borderWidth: 1 },
              ]}
            >
              <Text style={[styles.confirmCancelText, { color: colors.text }]}>
                {cancelLabel}
              </Text>
            </Pressable>
            <Pressable
              disabled={loading}
              onPress={onConfirm}
              style={[
                styles.confirmBtn,
                {
                  backgroundColor: destructive ? colors.danger : colors.primary,
                  opacity: loading ? 0.65 : 1,
                },
              ]}
            >
              {loading ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <Text style={styles.confirmActionText}>{confirmLabel}</Text>
              )}
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
};

export const PrimaryButton: React.FC<{
  title: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  color?: string;
  icon?: React.ReactNode;
}> = ({ title, onPress, loading, disabled, color, icon }) => {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        styles.primaryBtn,
        {
          backgroundColor: color || colors.primary,
          opacity: disabled || loading ? 0.55 : pressed ? 0.9 : 1,
        },
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color="#ffffff" />
      ) : (
        <>
          {icon}
          <Text style={styles.primaryBtnText}>{title}</Text>
        </>
      )}
    </Pressable>
  );
};

export const KeyboardScreen: React.FC<{
  children: React.ReactNode;
  refreshControl?: any;
}> = ({ children, refreshControl }) => {
  const { colors } = useTheme();
  return (
    <KeyboardAvoidingView
      style={[styles.flex, { backgroundColor: colors.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        style={styles.flex}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        refreshControl={refreshControl}
      >
        {children}
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  scrollContent: { padding: SPACING.lg, paddingBottom: 32, gap: 14 },
  fieldWrap: { gap: 6 },
  label: { fontSize: 12, fontWeight: '700' },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: RADIUS.md,
    paddingHorizontal: 12,
    minHeight: 46,
  },
  input: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    paddingVertical: 10,
  },
  chipScroll: { gap: 8, paddingVertical: 2, paddingRight: 16 },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    minHeight: 40,
    paddingHorizontal: 14,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipText: { fontSize: 12, fontWeight: '700' },
  segmentTrack: {
    flexDirection: 'row',
    borderRadius: RADIUS.md,
    borderWidth: 1,
    padding: 4,
    gap: 4,
  },
  segmentBtn: {
    flex: 1,
    minHeight: 40,
    borderRadius: RADIUS.sm,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
  },
  segmentText: { fontSize: 12, fontWeight: '800' },
  selectPill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: RADIUS.full,
    paddingHorizontal: 14,
    minHeight: 42,
    gap: 8,
  },
  selectText: { flex: 1, fontSize: 13, fontWeight: '600' },
  errorText: { fontSize: 11, fontWeight: '600' },
  selectList: { gap: 8 },
  selectOption: {
    minHeight: 46,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  selectOptionText: { fontSize: 13, fontWeight: '700', flex: 1 },
  emptySelect: { fontSize: 12, textAlign: 'center', paddingVertical: 16 },
  confirmOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  confirmBackdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
  },
  confirmCard: {
    width: '100%',
    maxWidth: 360,
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    padding: 20,
    gap: 12,
    elevation: 16,
  },
  confirmTitle: { fontSize: 16, fontWeight: '900' },
  confirmMsg: { fontSize: 13, lineHeight: 19 },
  confirmBtnRow: { flexDirection: 'row', gap: 10, marginTop: 6 },
  confirmBtn: {
    flex: 1,
    minHeight: 44,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  confirmCancelText: { fontSize: 13, fontWeight: '800' },
  confirmActionText: { color: '#ffffff', fontSize: 13, fontWeight: '800' },
  primaryBtn: {
    minHeight: 48,
    borderRadius: RADIUS.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 16,
  },
  primaryBtnText: { color: '#ffffff', fontSize: 13, fontWeight: '800' },
});
