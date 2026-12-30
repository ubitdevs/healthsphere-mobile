import React, { useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  TouchableOpacity,
  View,
  ViewStyle,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SHADOW } from '../theme/theme';
import { useResponsive } from '../theme/responsive';
import { formatEnum, getInitials } from '../utils/format';

export function ScreenContainer({
  children,
  style,
}: {
  children: React.ReactNode;
  style?: ViewStyle;
}) {
  const { horizontalPadding, contentMaxWidth } = useResponsive();
  return (
    <View
      style={[
        {
          width: '100%',
          maxWidth: contentMaxWidth,
          alignSelf: 'center',
          paddingHorizontal: Math.max(horizontalPadding, 16),
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

/** Architectural clinical surface card with crisp 1px hairline border + subtle elevation */
export function SurfaceCard({
  children,
  style,
  padded = true,
}: {
  children: React.ReactNode;
  style?: ViewStyle;
  padded?: boolean;
}) {
  return (
    <View style={[styles.surfaceCard, SHADOW.soft, padded && { padding: 16 }, style]}>
      {children}
    </View>
  );
}

/** Signature deep emerald-teal clinical hero card */
export function GradientHero({
  children,
  style,
}: {
  children: React.ReactNode;
  style?: ViewStyle;
}) {
  return (
    <LinearGradient
      colors={[COLORS.primaryDark, COLORS.primary, '#0D9488']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[styles.heroCard, SHADOW.floating, style]}
    >
      {children}
    </LinearGradient>
  );
}

/** Clean native mobile page header */
export function MobileHeader({
  eyebrow,
  title,
  subtitle,
  right,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  right?: React.ReactNode;
}) {
  return (
    <View style={styles.header}>
      <View style={{ flex: 1 }}>
        {eyebrow ? <Text style={styles.eyebrow}>{eyebrow}</Text> : null}
        <Text style={styles.headerTitle} numberOfLines={1}>{title}</Text>
        {subtitle ? <Text style={styles.headerSub} numberOfLines={2}>{subtitle}</Text> : null}
      </View>
      {right ? <View style={{ marginLeft: 12 }}>{right}</View> : null}
    </View>
  );
}

export function AvatarCircle({
  name,
  size = 46,
  tone = 'teal',
}: {
  name: string;
  size?: number;
  tone?: 'teal' | 'sky' | 'indigo' | 'amber' | 'white';
}) {
  const initials = getInitials(name);

  const palette = {
    teal: { bg: COLORS.primarySoft, fg: COLORS.primary, border: COLORS.primaryBorder },
    sky: { bg: COLORS.skyBg, fg: COLORS.sky, border: COLORS.skyBorder },
    indigo: { bg: COLORS.indigoBg, fg: COLORS.indigo, border: COLORS.indigoBorder },
    amber: { bg: COLORS.amberBg, fg: COLORS.amber, border: COLORS.amberBorder },
    white: { bg: 'rgba(255,255,255,0.18)', fg: '#FFFFFF', border: 'rgba(255,255,255,0.32)' },
  }[tone];

  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: palette.bg,
        borderWidth: 1,
        borderColor: palette.border,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Text style={{ color: palette.fg, fontWeight: '800', fontSize: Math.round(size * 0.35), letterSpacing: -0.3 }}>
        {initials}
      </Text>
    </View>
  );
}

export type PillTone = 'teal' | 'emerald' | 'amber' | 'rose' | 'sky' | 'indigo' | 'slate';

export function StatusPill({
  label,
  tone = 'teal',
  raw = false,
}: {
  label: string;
  tone?: PillTone;
  raw?: boolean;
}) {
  const map = {
    teal: { bg: COLORS.primarySoft, fg: COLORS.primary, border: COLORS.primaryBorder },
    emerald: { bg: COLORS.emeraldBg, fg: COLORS.emerald, border: COLORS.emeraldBorder },
    amber: { bg: COLORS.amberBg, fg: COLORS.amber, border: COLORS.amberBorder },
    rose: { bg: COLORS.roseBg, fg: COLORS.rose, border: COLORS.roseBorder },
    sky: { bg: COLORS.skyBg, fg: COLORS.sky, border: COLORS.skyBorder },
    indigo: { bg: COLORS.indigoBg, fg: COLORS.indigo, border: COLORS.indigoBorder },
    slate: { bg: COLORS.slateBg, fg: COLORS.slate, border: COLORS.slateBorder },
  }[tone];

  const display = raw
    ? typeof label === 'string'
      ? label
      : String((label as any)?.specialty || (label as any)?.name || label || '')
    : formatEnum(label);

  return (
    <View style={[styles.pill, { backgroundColor: map.bg, borderColor: map.border }]}>
      <Text style={[styles.pillText, { color: map.fg }]} numberOfLines={1}>
        {display}
      </Text>
    </View>
  );
}

export function ProgressBar({
  progress,
  color = COLORS.primary,
  trackColor = COLORS.border,
  height = 6,
}: {
  progress: number;
  color?: string;
  trackColor?: string;
  height?: number;
}) {
  const pct = Math.max(0, Math.min(100, Math.round(progress * 100)));
  return (
    <View style={[styles.track, { height, borderRadius: height, backgroundColor: trackColor }]}>
      <View style={{ width: `${pct}%`, height, borderRadius: height, backgroundColor: color }} />
    </View>
  );
}

/** Tactile mobile button with clean elevation & variants */
export function ActionButton({
  title,
  onPress,
  loading,
  disabled,
  icon,
  variant = 'primary',
  size = 'lg',
  style,
}: {
  title: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  icon?: keyof typeof Ionicons.glyphMap;
  variant?: 'primary' | 'tonal' | 'outline' | 'danger' | 'white';
  size?: 'sm' | 'md' | 'lg';
  style?: ViewStyle;
}) {
  const bg =
    variant === 'primary'
      ? COLORS.primary
      : variant === 'tonal'
        ? COLORS.primarySoft
        : variant === 'danger'
          ? COLORS.roseBg
          : COLORS.surface;
  const fg =
    variant === 'primary'
      ? '#FFFFFF'
      : variant === 'tonal' || variant === 'white'
        ? COLORS.primary
        : variant === 'danger'
          ? COLORS.rose
          : COLORS.ink;
  const borderWidth = variant === 'outline' || variant === 'danger' || variant === 'tonal' ? 1 : 0;
  const borderColor =
    variant === 'outline'
      ? COLORS.borderStrong
      : variant === 'danger'
        ? COLORS.roseBorder
        : variant === 'tonal'
          ? COLORS.primaryBorder
          : 'transparent';

  const padY = size === 'sm' ? 8 : size === 'md' ? 11 : 14;
  const radius = size === 'sm' ? 10 : 14;

  return (
    <TouchableOpacity
      activeOpacity={0.82}
      disabled={disabled || loading}
      onPress={onPress}
      style={[
        styles.btn,
        {
          backgroundColor: bg,
          borderWidth,
          borderColor,
          paddingVertical: padY,
          borderRadius: radius,
          opacity: disabled || loading ? 0.5 : 1,
        },
        variant === 'primary' && size === 'lg' && SHADOW.floating,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={fg} size="small" />
      ) : (
        <View style={styles.btnInner}>
          {icon ? <Ionicons name={icon} size={size === 'sm' ? 15 : 18} color={fg} /> : null}
          <Text style={[styles.btnText, size === 'sm' && { fontSize: 12.5 }, { color: fg }]} numberOfLines={1}>
            {title}
          </Text>
        </View>
      )}
    </TouchableOpacity>
  );
}

/** Crisp bordered mobile TextInput (no ugly browser focus ring) */
export function FilledInput({
  label,
  icon,
  rightSlot,
  style,
  containerStyle,
  ...rest
}: TextInputProps & {
  label?: string;
  icon?: keyof typeof Ionicons.glyphMap;
  rightSlot?: React.ReactNode;
  containerStyle?: ViewStyle;
}) {
  const [focused, setFocused] = useState(false);

  return (
    <View style={[{ marginBottom: 12 }, containerStyle]}>
      {label ? <Text style={styles.inputLabel}>{label}</Text> : null}
      <View
        style={[
          styles.inputWrap,
          focused && { backgroundColor: COLORS.surface, borderColor: COLORS.primary },
        ]}
      >
        {icon ? (
          <Ionicons name={icon} size={17} color={focused ? COLORS.primary : COLORS.muted} />
        ) : null}
        <TextInput
          placeholderTextColor={COLORS.placeholder}
          onFocus={(e) => {
            setFocused(true);
            rest.onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            rest.onBlur?.(e);
          }}
          style={[
            styles.inputNative,
            Platform.OS === 'web' && ({ outlineStyle: 'none' } as any),
            style,
          ]}
          {...rest}
        />
        {rightSlot}
      </View>
    </View>
  );
}

/** Inline search input for long clinical/admin lists */
export function SearchBar({
  value,
  onChangeText,
  placeholder = 'Search...',
}: {
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
}) {
  return (
    <View style={[styles.searchWrap, SHADOW.soft]}>
      <Ionicons name="search-outline" size={18} color={COLORS.muted} />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={COLORS.placeholder}
        style={[styles.searchInput, Platform.OS === 'web' && ({ outlineStyle: 'none' } as any)]}
      />
      {value.length > 0 && (
        <TouchableOpacity onPress={() => onChangeText('')} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
          <Ionicons name="close-circle" size={17} color={COLORS.placeholder} />
        </TouchableOpacity>
      )}
    </View>
  );
}

export function BannerAlert({
  message,
  tone = 'rose',
  title,
}: {
  message: string;
  tone?: 'rose' | 'emerald' | 'amber' | 'sky';
  title?: string;
}) {
  const map = {
    rose: { bg: COLORS.roseBg, fg: COLORS.rose, border: COLORS.roseBorder, icon: 'alert-circle' as const },
    emerald: { bg: COLORS.emeraldBg, fg: COLORS.emerald, border: COLORS.emeraldBorder, icon: 'checkmark-circle' as const },
    amber: { bg: COLORS.amberBg, fg: COLORS.amber, border: COLORS.amberBorder, icon: 'warning' as const },
    sky: { bg: COLORS.skyBg, fg: COLORS.sky, border: COLORS.skyBorder, icon: 'information-circle' as const },
  }[tone];

  return (
    <View style={[styles.banner, { backgroundColor: map.bg, borderColor: map.border, borderLeftColor: map.fg }]}>
      <Ionicons name={map.icon} size={18} color={map.fg} style={{ marginTop: 1 }} />
      <View style={{ flex: 1 }}>
        {title ? <Text style={[styles.bannerTitle, { color: map.fg }]}>{title}</Text> : null}
        <Text style={[styles.bannerTxt, { color: map.fg }]}>{message}</Text>
      </View>
    </View>
  );
}

/** Cross-platform confirmation modal (replaces Alert.alert which is a no-op on RN Web) */
export function ConfirmModal({
  visible,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  destructive = false,
  onConfirm,
  onCancel,
}: {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <View style={styles.confirmBackdrop}>
        <View style={[styles.confirmBox, SHADOW.card]}>
          <Text style={styles.confirmTitle}>{title}</Text>
          <Text style={styles.confirmMsg}>{message}</Text>
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 18 }}>
            <ActionButton title={cancelLabel} variant="outline" size="md" onPress={onCancel} style={{ flex: 1 }} />
            <ActionButton
              title={confirmLabel}
              variant={destructive ? 'danger' : 'primary'}
              size="md"
              onPress={onConfirm}
              style={{ flex: 1 }}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
}

export function SectionTitle({
  title,
  action,
  onAction,
}: {
  title: string;
  action?: string;
  onAction?: () => void;
}) {
  return (
    <View style={styles.secRow}>
      <Text style={styles.secText}>{title}</Text>
      {action && onAction ? (
        <TouchableOpacity onPress={onAction} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
          <Text style={styles.secAction}>{action}</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

export function SheetHandle() {
  return (
    <View style={{ alignItems: 'center', marginBottom: 14 }}>
      <View style={{ width: 40, height: 4, borderRadius: 2, backgroundColor: '#CBD5E1' }} />
    </View>
  );
}

export function EmptyView({
  icon = 'folder-open-outline',
  title,
  subtitle,
}: {
  icon?: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle?: string;
}) {
  return (
    <View style={styles.empty}>
      <View style={styles.emptyIcon}>
        <Ionicons name={icon} size={22} color={COLORS.primary} />
      </View>
      <Text style={styles.emptyTitle}>{title}</Text>
      {subtitle ? <Text style={styles.emptySub}>{subtitle}</Text> : null}
    </View>
  );
}

/** Apple Health / iOS Settings-style grouped section container with subtle uppercase label */
export function SectionGroup({
  title,
  action,
  onAction,
  children,
}: {
  title: string;
  action?: string;
  onAction?: () => void;
  children: React.ReactNode;
}) {
  return (
    <View style={styles.groupWrap}>
      <View style={styles.groupHead}>
        <Text style={styles.groupLabel}>{title}</Text>
        {action && onAction ? (
          <TouchableOpacity onPress={onAction} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
            <Text style={styles.secAction}>{action}</Text>
          </TouchableOpacity>
        ) : null}
      </View>
      <View style={[styles.groupCard, SHADOW.soft]}>{children}</View>
    </View>
  );
}

/** Clean inset list row with colored icon badge, title, subtitle, right value/pill, and chevron */
export function SectionListRow({
  icon,
  iconBg = COLORS.primarySoft,
  iconColor = COLORS.primary,
  title,
  subtitle,
  rightText,
  rightSlot,
  onPress,
  isFirst = false,
  showChevron = true,
}: {
  icon?: keyof typeof Ionicons.glyphMap;
  iconBg?: string;
  iconColor?: string;
  title: string;
  subtitle?: string;
  rightText?: string;
  rightSlot?: React.ReactNode;
  onPress?: () => void;
  isFirst?: boolean;
  showChevron?: boolean;
}) {
  const inner = (
    <View style={[styles.listRow, !isFirst && styles.listRowBorder]}>
      {icon ? (
        <View style={[styles.listIcon, { backgroundColor: iconBg }]}>
          <Ionicons name={icon} size={18} color={iconColor} />
        </View>
      ) : null}
      <View style={{ flex: 1 }}>
        <Text style={styles.listTitle} numberOfLines={1}>{title}</Text>
        {subtitle ? <Text style={styles.listSub} numberOfLines={1}>{subtitle}</Text> : null}
      </View>
      {rightText ? <Text style={styles.listRightTxt}>{rightText}</Text> : null}
      {rightSlot}
      {onPress && showChevron ? (
        <Ionicons name="chevron-forward" size={17} color={COLORS.placeholder} style={{ marginLeft: 4 }} />
      ) : null}
    </View>
  );

  if (onPress) {
    return (
      <TouchableOpacity activeOpacity={0.72} onPress={onPress}>
        {inner}
      </TouchableOpacity>
    );
  }
  return inner;
}

/** Clean drill-down sub-screen navigation bar with Back button */
export function SubScreenHeader({
  title,
  subtitle,
  backLabel = 'Back',
  onBack,
  right,
}: {
  title: string;
  subtitle?: string;
  backLabel?: string;
  onBack: () => void;
  right?: React.ReactNode;
}) {
  return (
    <View style={styles.subHeadWrap}>
      <TouchableOpacity onPress={onBack} style={styles.subBackBtn} activeOpacity={0.7}>
        <Ionicons name="chevron-back" size={20} color={COLORS.primary} />
        <Text style={styles.subBackTxt}>{backLabel}</Text>
      </TouchableOpacity>
      <View style={styles.subTitleRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle} numberOfLines={1}>{title}</Text>
          {subtitle ? <Text style={styles.headerSub} numberOfLines={1}>{subtitle}</Text> : null}
        </View>
        {right ? <View style={{ marginLeft: 10 }}>{right}</View> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  surfaceCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 12,
  },
  heroCard: {
    borderRadius: 22,
    padding: 18,
    marginBottom: 14,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 12,
    paddingBottom: 14,
  },
  eyebrow: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.primary,
    textTransform: 'uppercase',
    letterSpacing: 0.9,
    marginBottom: 2,
  },
  headerTitle: {
    fontSize: 23,
    fontWeight: '800',
    color: COLORS.ink,
    letterSpacing: -0.5,
  },
  headerSub: {
    fontSize: 13,
    color: COLORS.muted,
    marginTop: 2,
    lineHeight: 18,
  },
  pill: {
    paddingHorizontal: 9,
    paddingVertical: 3.5,
    borderRadius: 999,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  pillText: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: -0.1,
  },
  track: {
    width: '100%',
    overflow: 'hidden',
  },
  btn: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
  },
  btnInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  btnText: {
    fontSize: 14.5,
    fontWeight: '700',
    letterSpacing: -0.1,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.inkSecondary,
    marginBottom: 5,
    marginLeft: 2,
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    backgroundColor: COLORS.surface,
    borderWidth: 1.25,
    borderColor: COLORS.borderStrong,
    borderRadius: 12,
    paddingHorizontal: 12,
  },
  inputNative: {
    flex: 1,
    paddingVertical: 11,
    fontSize: 14.5,
    color: COLORS.ink,
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    paddingHorizontal: 13,
    marginBottom: 12,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 11,
    fontSize: 14,
    color: COLORS.ink,
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    borderRadius: 14,
    borderWidth: 1,
    borderLeftWidth: 4,
    padding: 12,
    marginBottom: 12,
  },
  bannerTitle: {
    fontSize: 12.5,
    fontWeight: '800',
    marginBottom: 2,
  },
  bannerTxt: {
    fontSize: 12.5,
    fontWeight: '600',
    lineHeight: 18,
  },
  confirmBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  confirmBox: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: COLORS.surface,
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  confirmTitle: { fontSize: 18, fontWeight: '800', color: COLORS.ink },
  confirmMsg: { fontSize: 13.5, color: COLORS.muted, marginTop: 6, lineHeight: 20 },
  secRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
    marginBottom: 10,
  },
  secText: {
    fontSize: 15.5,
    fontWeight: '800',
    color: COLORS.ink,
    letterSpacing: -0.2,
  },
  secAction: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.primary,
  },
  empty: {
    alignItems: 'center',
    paddingVertical: 22,
    paddingHorizontal: 16,
  },
  emptyIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  emptyTitle: { fontSize: 14.5, fontWeight: '700', color: COLORS.ink },
  emptySub: { fontSize: 12.5, color: COLORS.muted, textAlign: 'center', marginTop: 4, lineHeight: 18 },
  groupWrap: { marginTop: 14, marginBottom: 4 },
  groupHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 4,
    marginBottom: 8,
  },
  groupLabel: {
    fontSize: 11.5,
    fontWeight: '800',
    color: COLORS.muted,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  groupCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
  },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 15,
    paddingVertical: 13,
  },
  listRowBorder: {
    borderTopWidth: 1,
    borderTopColor: COLORS.divider,
  },
  listIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listTitle: { fontSize: 14.5, fontWeight: '700', color: COLORS.ink },
  listSub: { fontSize: 12, color: COLORS.muted, marginTop: 2 },
  listRightTxt: { fontSize: 13, fontWeight: '700', color: COLORS.muted },
  subHeadWrap: { paddingTop: 6, paddingBottom: 12 },
  subBackBtn: { flexDirection: 'row', alignItems: 'center', gap: 2, marginLeft: -4, marginBottom: 6, alignSelf: 'flex-start' },
  subBackTxt: { fontSize: 14, fontWeight: '700', color: COLORS.primary },
  subTitleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
});
