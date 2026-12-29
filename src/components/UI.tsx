import React from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  ViewStyle,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, GRADIENTS, SHADOW } from '../theme/theme';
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

export function Card({
  children,
  style,
}: {
  children: React.ReactNode;
  style?: ViewStyle;
}) {
  return <View style={[styles.card, SHADOW.card, style]}>{children}</View>;
}

export function AvatarMedallion({
  name,
  size = 44,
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

  const colors = {
    teal: ['#0F766E', '#14B8A6'] as const,
    blue: ['#1D4ED8', '#38BDF8'] as const,
    purple: ['#7C3AED', '#A78BFA'] as const,
    amber: ['#B45309', '#F59E0B'] as const,
  }[tone];

  return (
    <LinearGradient
      colors={colors}
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.34,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Text style={{ color: '#FFFFFF', fontWeight: '800', fontSize: Math.round(size * 0.36) }}>
        {initials}
      </Text>
    </LinearGradient>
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
    teal: { bg: COLORS.primarySoft, fg: COLORS.primary, bd: '#99F6E4' },
    green: { bg: COLORS.successBg, fg: COLORS.success, bd: '#A7F3D0' },
    amber: { bg: COLORS.warningBg, fg: COLORS.warning, bd: '#FDE68A' },
    red: { bg: COLORS.dangerBg, fg: COLORS.danger, bd: '#FECDD3' },
    blue: { bg: COLORS.infoBg, fg: COLORS.info, bd: '#BFDBFE' },
    purple: { bg: COLORS.purpleBg, fg: COLORS.purple, bd: '#DDD6FE' },
  }[tone];

  return (
    <View style={[styles.badge, { backgroundColor: map.bg, borderColor: map.bd }]}>
      <Text style={[styles.badgeText, { color: map.fg }]} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

export function PrimaryButton({
  title,
  onPress,
  loading,
  disabled,
  icon,
  variant = 'primary',
  style,
}: {
  title: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  icon?: keyof typeof Ionicons.glyphMap;
  variant?: 'primary' | 'secondary' | 'danger';
  style?: ViewStyle;
}) {
  if (variant === 'primary') {
    return (
      <TouchableOpacity
        activeOpacity={0.85}
        disabled={disabled || loading}
        onPress={onPress}
        style={[{ borderRadius: 16, overflow: 'hidden', opacity: disabled || loading ? 0.6 : 1 }, style]}
      >
        <LinearGradient colors={GRADIENTS.tealBtn} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.btn}>
          {loading ? (
            <ActivityIndicator color="#FFFFFF" size="small" />
          ) : (
            <View style={styles.btnInner}>
              {icon && <Ionicons name={icon} size={17} color="#FFFFFF" />}
              <Text style={[styles.btnText, { color: '#FFFFFF' }]}>{title}</Text>
            </View>
          )}
        </LinearGradient>
      </TouchableOpacity>
    );
  }

  const bg = variant === 'danger' ? COLORS.dangerBg : COLORS.surface;
  const fg = variant === 'danger' ? COLORS.danger : COLORS.ink;
  const bd = variant === 'danger' ? '#FECDD3' : COLORS.border;

  return (
    <TouchableOpacity
      activeOpacity={0.82}
      disabled={disabled || loading}
      onPress={onPress}
      style={[
        styles.btn,
        {
          backgroundColor: bg,
          borderWidth: 1,
          borderColor: bd,
          opacity: disabled || loading ? 0.6 : 1,
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={fg} size="small" />
      ) : (
        <View style={styles.btnInner}>
          {icon && <Ionicons name={icon} size={17} color={fg} />}
          <Text style={[styles.btnText, { color: fg }]}>{title}</Text>
        </View>
      )}
    </TouchableOpacity>
  );
}

export function SectionHeader({
  title,
  actionLabel,
  onAction,
}: {
  title: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <View style={styles.sectionHeader}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {actionLabel && onAction && (
        <TouchableOpacity onPress={onAction} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
          <Text style={styles.sectionAction}>{actionLabel} →</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

export function EmptyState({
  title,
  subtitle,
  icon = 'sparkles-outline',
}: {
  title: string;
  subtitle?: string;
  icon?: keyof typeof Ionicons.glyphMap;
}) {
  return (
    <View style={styles.empty}>
      <View style={styles.emptyIcon}>
        <Ionicons name={icon} size={24} color={COLORS.primary} />
      </View>
      <Text style={styles.emptyTitle}>{title}</Text>
      {subtitle ? <Text style={styles.emptySub}>{subtitle}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 22,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    marginBottom: 12,
  },
  barTrack: {
    width: '100%',
    backgroundColor: COLORS.borderLight,
    overflow: 'hidden',
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  badgeText: {
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  btn: {
    minHeight: 50,
    borderRadius: 16,
    paddingHorizontal: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnInner: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  btnText: {
    fontSize: 14.5,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 18,
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 16.5,
    fontWeight: '800',
    color: COLORS.ink,
    letterSpacing: -0.2,
  },
  sectionAction: {
    fontSize: 12.5,
    fontWeight: '700',
    color: COLORS.primary,
  },
  empty: {
    paddingVertical: 26,
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  emptyIcon: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: COLORS.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.ink,
  },
  emptySub: {
    fontSize: 12.5,
    color: COLORS.muted,
    textAlign: 'center',
    marginTop: 4,
    lineHeight: 18,
  },
});
