import React, { useState } from 'react';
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
          paddingHorizontal: Math.max(horizontalPadding, 18),
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

/** Modern borderless elevated surface card (Apple Health / Revolut style) */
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
    <View style={[styles.surfaceCard, SHADOW.soft, padded && { padding: 18 }, style]}>
      {children}
    </View>
  );
}

/** Clean native mobile page header — large bold typography, no clunky outer box */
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
  tone?: 'teal' | 'sky' | 'indigo' | 'amber';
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

  const palette = {
    teal: { bg: COLORS.primarySoft, fg: COLORS.primary },
    sky: { bg: COLORS.skyBg, fg: COLORS.sky },
    indigo: { bg: COLORS.indigoBg, fg: COLORS.indigo },
    amber: { bg: COLORS.amberBg, fg: COLORS.amber },
  }[tone];

  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: palette.bg,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Text style={{ color: palette.fg, fontWeight: '800', fontSize: Math.round(size * 0.36) }}>
        {initials}
      </Text>
    </View>
  );
}

export function StatusPill({
  label,
  tone = 'teal',
}: {
  label: string;
  tone?: 'teal' | 'emerald' | 'amber' | 'rose' | 'sky' | 'indigo';
}) {
  const map = {
    teal: { bg: COLORS.primarySoft, fg: COLORS.primary },
    emerald: { bg: COLORS.emeraldBg, fg: COLORS.emerald },
    amber: { bg: COLORS.amberBg, fg: COLORS.amber },
    rose: { bg: COLORS.roseBg, fg: COLORS.rose },
    sky: { bg: COLORS.skyBg, fg: COLORS.sky },
    indigo: { bg: COLORS.indigoBg, fg: COLORS.indigo },
  }[tone];

  return (
    <View style={[styles.pill, { backgroundColor: map.bg }]}>
      <Text style={[styles.pillText, { color: map.fg }]} numberOfLines={1}>
        {label}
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
    <View style={[styles.track, { height, borderRadius: height }]}>
      <View style={{ width: `${pct}%`, height, borderRadius: height, backgroundColor: color }} />
    </View>
  );
}

/** 50px modern tactile mobile button */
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
  variant?: 'primary' | 'tonal' | 'outline' | 'danger';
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
      : variant === 'tonal'
        ? COLORS.primary
        : variant === 'danger'
          ? COLORS.rose
          : COLORS.ink;
  const borderWidth = variant === 'outline' ? 1.2 : 0;
  const borderColor = variant === 'outline' ? '#CBD5E1' : 'transparent';

  const padY = size === 'sm' ? 9 : size === 'md' ? 12 : 15;
  const radius = size === 'sm' ? 12 : 16;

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
          opacity: disabled || loading ? 0.55 : 1,
        },
        variant === 'primary' && size === 'lg' && SHADOW.floating,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={fg} size="small" />
      ) : (
        <View style={styles.btnInner}>
          {icon ? <Ionicons name={icon} size={size === 'sm' ? 16 : 18} color={fg} /> : null}
          <Text style={[styles.btnText, size === 'sm' && { fontSize: 13 }, { color: fg }]}>
            {title}
          </Text>
        </View>
      )}
    </TouchableOpacity>
  );
}

/** Modern soft-filled mobile TextInput with active teal focus ring */
export function FilledInput({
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
  const [focused, setFocused] = useState(false);

  return (
    <View style={{ marginBottom: 14 }}>
      {label ? <Text style={styles.inputLabel}>{label}</Text> : null}
      <View
        style={[
          styles.inputWrap,
          focused && { backgroundColor: COLORS.surface, borderColor: COLORS.primary },
        ]}
      >
        {icon ? (
          <Ionicons name={icon} size={18} color={focused ? COLORS.primary : COLORS.muted} />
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
          style={[styles.inputNative, style]}
          {...rest}
        />
        {rightSlot}
      </View>
    </View>
  );
}

export function BannerAlert({
  message,
  tone = 'rose',
}: {
  message: string;
  tone?: 'rose' | 'emerald' | 'amber' | 'sky';
}) {
  const map = {
    rose: { bg: COLORS.roseBg, fg: COLORS.rose, icon: 'alert-circle' as const },
    emerald: { bg: COLORS.emeraldBg, fg: COLORS.emerald, icon: 'checkmark-circle' as const },
    amber: { bg: COLORS.amberBg, fg: COLORS.amber, icon: 'warning' as const },
    sky: { bg: COLORS.skyBg, fg: COLORS.sky, icon: 'information-circle' as const },
  }[tone];

  return (
    <View style={[styles.banner, { backgroundColor: map.bg }]}>
      <Ionicons name={map.icon} size={18} color={map.fg} />
      <Text style={[styles.bannerTxt, { color: map.fg }]}>{message}</Text>
    </View>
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
        <Ionicons name={icon} size={24} color={COLORS.muted} />
      </View>
      <Text style={styles.emptyTitle}>{title}</Text>
      {subtitle ? <Text style={styles.emptySub}>{subtitle}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  surfaceCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 20,
    marginBottom: 14,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 10,
    paddingBottom: 16,
  },
  eyebrow: {
    fontSize: 11.5,
    fontWeight: '700',
    color: COLORS.primary,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: 2,
  },
  headerTitle: {
    fontSize: 24,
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
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    alignSelf: 'flex-start',
  },
  pillText: {
    fontSize: 11,
    fontWeight: '700',
  },
  track: {
    width: '100%',
    backgroundColor: COLORS.surfaceInput,
    overflow: 'hidden',
  },
  btn: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
  },
  btnInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  btnText: {
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: -0.1,
  },
  inputLabel: {
    fontSize: 12.5,
    fontWeight: '700',
    color: COLORS.inkSecondary,
    marginBottom: 6,
    marginLeft: 2,
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.surfaceInput,
    borderWidth: 1.5,
    borderColor: 'transparent',
    borderRadius: 14,
    paddingHorizontal: 14,
  },
  inputNative: {
    flex: 1,
    paddingVertical: 13,
    fontSize: 15,
    color: COLORS.ink,
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 14,
    padding: 12,
    marginBottom: 14,
  },
  bannerTxt: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 18,
  },
  secRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
    marginBottom: 10,
  },
  secText: {
    fontSize: 16,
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
    paddingVertical: 26,
    paddingHorizontal: 18,
  },
  emptyIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: COLORS.surfaceInput,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  emptyTitle: { fontSize: 15, fontWeight: '700', color: COLORS.ink },
  emptySub: { fontSize: 13, color: COLORS.muted, textAlign: 'center', marginTop: 4, lineHeight: 18 },
});
