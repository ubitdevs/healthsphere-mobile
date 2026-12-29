import React from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  TouchableOpacity,
  View,
  ViewStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SHADOW } from '../theme/theme';
import { useResponsive } from '../theme/responsive';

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
          paddingHorizontal: horizontalPadding,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

/** Exact mobile equivalent of Web DashboardLayout top header bar */
export function TopBar({
  roleLabel,
  onBellPress,
  rightAction,
}: {
  roleLabel?: string;
  onBellPress?: () => void;
  rightAction?: React.ReactNode;
}) {
  return (
    <View style={styles.topBar}>
      <View style={styles.brandRow}>
        <View style={styles.brandIcon}>
          <Ionicons name="pulse" size={18} color="#FFFFFF" />
        </View>
        <Text style={styles.brandWord}>
          Health<Text style={{ color: COLORS.accent }}>Sphere</Text>
        </Text>
        {roleLabel ? (
          <View style={styles.rolePill}>
            <Text style={styles.rolePillText}>{roleLabel}</Text>
          </View>
        ) : null}
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        {rightAction}
        {onBellPress ? (
          <TouchableOpacity onPress={onBellPress} style={styles.iconBtn} activeOpacity={0.75}>
            <Ionicons name="notifications-outline" size={19} color={COLORS.inkSecondary} />
          </TouchableOpacity>
        ) : null}
      </View>
    </View>
  );
}

/** Exact mobile equivalent of Web DashboardPageHero.tsx — calm white architectural card */
export function PageHero({
  title,
  subtitle,
  badge,
  right,
  footer,
}: {
  title: string;
  subtitle: string;
  badge?: string;
  right?: React.ReactNode;
  footer?: React.ReactNode;
}) {
  return (
    <View style={[styles.heroCard, SHADOW.surface]}>
      <View style={styles.heroRow}>
        <View style={{ flex: 1 }}>
          {badge ? (
            <View style={{ marginBottom: 6, alignSelf: 'flex-start' }}>
              <Badge label={badge} tone="teal" />
            </View>
          ) : null}
          <Text style={styles.heroTitle}>{title}</Text>
          <Text style={styles.heroSub}>{subtitle}</Text>
        </View>
        {right ? <View style={{ marginLeft: 12 }}>{right}</View> : null}
      </View>
      {footer ? <View style={styles.heroFooter}>{footer}</View> : null}
    </View>
  );
}

export function Card({
  children,
  style,
}: {
  children: React.ReactNode;
  style?: ViewStyle;
}) {
  return <View style={[styles.card, SHADOW.surface, style]}>{children}</View>;
}

export function AvatarMedallion({
  name,
  size = 42,
  tone = 'teal',
}: {
  name: string;
  size?: number;
  tone?: 'teal' | 'blue' | 'purple' | 'amber';
}) {
  const initials =
    name
      .replace(/^Dr\.?\s+/i, '')
      .replace(/^Prof\.?\s+/i, '')
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase())
      .join('') || 'HS';

  const map = {
    teal: { bg: COLORS.primarySoft, fg: COLORS.primary, bd: COLORS.primaryRing },
    blue: { bg: COLORS.infoBg, fg: COLORS.info, bd: COLORS.infoBorder },
    purple: { bg: COLORS.purpleBg, fg: COLORS.purple, bd: COLORS.purpleBorder },
    amber: { bg: COLORS.warningBg, fg: COLORS.warning, bd: COLORS.warningBorder },
  }[tone];

  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: 12,
        backgroundColor: map.bg,
        borderWidth: 1,
        borderColor: map.bd,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Text style={{ color: map.fg, fontWeight: '700', fontSize: Math.round(size * 0.36) }}>
        {initials}
      </Text>
    </View>
  );
}

export function ProgressBar({
  progress,
  color = COLORS.primary,
  height = 6,
}: {
  progress: number;
  color?: string;
  height?: number;
}) {
  const pct = Math.max(0, Math.min(100, Math.round(progress * 100)));
  return (
    <View style={[styles.barTrack, { height, borderRadius: height }]}>
      <View style={{ width: `${pct}%`, height, borderRadius: height, backgroundColor: color }} />
    </View>
  );
}

export function Badge({
  label,
  tone = 'teal',
}: {
  label: string;
  tone?: 'teal' | 'green' | 'amber' | 'red' | 'blue' | 'purple';
}) {
  const map = {
    teal: { bg: COLORS.primarySoft, fg: COLORS.primary, bd: COLORS.primaryRing },
    green: { bg: COLORS.successBg, fg: COLORS.success, bd: COLORS.successBorder },
    amber: { bg: COLORS.warningBg, fg: COLORS.warning, bd: COLORS.warningBorder },
    red: { bg: COLORS.dangerBg, fg: COLORS.danger, bd: COLORS.dangerBorder },
    blue: { bg: COLORS.infoBg, fg: COLORS.info, bd: COLORS.infoBorder },
    purple: { bg: COLORS.purpleBg, fg: COLORS.purple, bd: COLORS.purpleBorder },
  }[tone];

  return (
    <View style={[styles.badge, { backgroundColor: map.bg, borderColor: map.bd }]}>
      <Text style={[styles.badgeText, { color: map.fg }]} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

/** Exact flat architectural button matching Web .btn-primary / .btn-secondary */
export function PrimaryButton({
  title,
  onPress,
  loading,
  disabled,
  icon,
  variant = 'primary',
  size = 'md',
  style,
}: {
  title: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  icon?: keyof typeof Ionicons.glyphMap;
  variant?: 'primary' | 'secondary' | 'danger';
  size?: 'sm' | 'md';
  style?: ViewStyle;
}) {
  const bg =
    variant === 'primary'
      ? COLORS.primary
      : variant === 'danger'
        ? COLORS.dangerBg
        : COLORS.surface;
  const fg =
    variant === 'primary'
      ? '#FFFFFF'
      : variant === 'danger'
        ? COLORS.danger
        : COLORS.inkSecondary;
  const bd =
    variant === 'primary'
      ? COLORS.primary
      : variant === 'danger'
        ? COLORS.dangerBorder
        : COLORS.borderInput;

  return (
    <TouchableOpacity
      activeOpacity={0.82}
      disabled={disabled || loading}
      onPress={onPress}
      style={[
        styles.btn,
        size === 'sm' && styles.btnSm,
        { backgroundColor: bg, borderColor: bd, opacity: disabled || loading ? 0.55 : 1 },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={fg} size="small" />
      ) : (
        <View style={styles.btnInner}>
          {icon ? <Ionicons name={icon} size={size === 'sm' ? 15 : 17} color={fg} /> : null}
          <Text style={[styles.btnText, size === 'sm' && { fontSize: 12.5 }, { color: fg }]}>
            {title}
          </Text>
        </View>
      )}
    </TouchableOpacity>
  );
}

/** Exact Web .input-field equivalent */
export function InputField({
  label,
  icon,
  rightSlot,
  style,
  ...rest
}: TextInputProps & {
  label?: string;
  icon?: keyof typeof Ionicons.glyphMap;
  rightSlot?: React.ReactNode;
}) {
  return (
    <View style={{ marginBottom: 12 }}>
      {label ? <Text style={styles.inputLabel}>{label}</Text> : null}
      <View style={styles.inputBox}>
        {icon ? <Ionicons name={icon} size={17} color={COLORS.placeholder} /> : null}
        <TextInput
          placeholderTextColor={COLORS.placeholder}
          style={[styles.inputNative, style]}
          {...rest}
        />
        {rightSlot}
      </View>
    </View>
  );
}

export function InlineAlert({
  message,
  tone = 'red',
}: {
  message: string;
  tone?: 'red' | 'green' | 'amber' | 'blue';
}) {
  const map = {
    red: { bg: COLORS.dangerBg, fg: COLORS.danger, bd: COLORS.dangerBorder, icon: 'alert-circle-outline' as const },
    green: { bg: COLORS.successBg, fg: COLORS.success, bd: COLORS.successBorder, icon: 'checkmark-circle-outline' as const },
    amber: { bg: COLORS.warningBg, fg: COLORS.warning, bd: COLORS.warningBorder, icon: 'warning-outline' as const },
    blue: { bg: COLORS.infoBg, fg: COLORS.info, bd: COLORS.infoBorder, icon: 'information-circle-outline' as const },
  }[tone];

  return (
    <View style={[styles.alertBox, { backgroundColor: map.bg, borderColor: map.bd }]}>
      <Ionicons name={map.icon} size={16} color={map.fg} style={{ marginTop: 1 }} />
      <Text style={[styles.alertText, { color: map.fg }]}>{message}</Text>
    </View>
  );
}

export function SectionHeader({
  title,
  subtitle,
  actionLabel,
  onAction,
}: {
  title: string;
  subtitle?: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <View style={styles.sectionHeader}>
      <View style={{ flex: 1 }}>
        <Text style={styles.sectionTitle}>{title}</Text>
        {subtitle ? <Text style={styles.sectionSub}>{subtitle}</Text> : null}
      </View>
      {actionLabel && onAction ? (
        <TouchableOpacity onPress={onAction} activeOpacity={0.75}>
          <Text style={styles.sectionAction}>{actionLabel}</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

export function EmptyState({
  title,
  subtitle,
  icon = 'document-text-outline',
}: {
  title: string;
  subtitle?: string;
  icon?: keyof typeof Ionicons.glyphMap;
}) {
  return (
    <View style={styles.empty}>
      <View style={styles.emptyIcon}>
        <Ionicons name={icon} size={22} color={COLORS.muted} />
      </View>
      <Text style={styles.emptyTitle}>{title}</Text>
      {subtitle ? <Text style={styles.emptySub}>{subtitle}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    marginBottom: 8,
  },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  brandIcon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandWord: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.ink,
    letterSpacing: -0.4,
  },
  rolePill: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  rolePillText: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.muted,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 14,
  },
  heroRow: { flexDirection: 'row', alignItems: 'center' },
  heroTitle: {
    fontSize: 19,
    fontWeight: '700',
    color: COLORS.ink,
    letterSpacing: -0.3,
  },
  heroSub: {
    fontSize: 12.5,
    color: COLORS.muted,
    marginTop: 3,
    lineHeight: 18,
  },
  heroFooter: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderLight,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 12,
  },
  barTrack: {
    width: '100%',
    backgroundColor: COLORS.surfaceMuted,
    overflow: 'hidden',
  },
  badge: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '600',
  },
  btn: {
    borderRadius: 12,
    borderWidth: 1,
    paddingVertical: 12,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnSm: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 10,
  },
  btnInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  btnText: {
    fontSize: 14,
    fontWeight: '600',
  },
  inputLabel: {
    fontSize: 12.5,
    fontWeight: '600',
    color: COLORS.inkSecondary,
    marginBottom: 5,
  },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderInput,
    borderRadius: 12,
    paddingHorizontal: 12,
  },
  inputNative: {
    flex: 1,
    paddingVertical: 11,
    fontSize: 14,
    color: COLORS.ink,
  },
  alertBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    borderWidth: 1,
    borderRadius: 12,
    padding: 11,
    marginBottom: 12,
  },
  alertText: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: '500',
    lineHeight: 18,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 10,
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.ink,
    letterSpacing: -0.2,
  },
  sectionSub: {
    fontSize: 12,
    color: COLORS.muted,
    marginTop: 2,
  },
  sectionAction: {
    fontSize: 12.5,
    fontWeight: '600',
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
    borderRadius: 12,
    backgroundColor: COLORS.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  emptyTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.ink,
  },
  emptySub: {
    fontSize: 12,
    color: COLORS.muted,
    textAlign: 'center',
    marginTop: 4,
    lineHeight: 17,
  },
});
