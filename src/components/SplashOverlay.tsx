import React, { useEffect, useRef } from 'react';
import { Animated, Image, StyleSheet, Text, View } from 'react-native';
import { COLORS, SHADOW } from '../theme/theme';

/** Clean daylight architectural splash synced with HealthSphere Web brand */
export default function SplashOverlay({ onFinish }: { onFinish: () => void }) {
  const fade = useRef(new Animated.Value(1)).current;
  const scale = useRef(new Animated.Value(0.92)).current;

  useEffect(() => {
    Animated.spring(scale, {
      toValue: 1,
      tension: 65,
      friction: 9,
      useNativeDriver: true,
    }).start();

    const timer = setTimeout(() => {
      Animated.timing(fade, {
        toValue: 0,
        duration: 280,
        useNativeDriver: true,
      }).start(() => onFinish());
    }, 950);

    return () => clearTimeout(timer);
  }, [fade, onFinish, scale]);

  return (
    <Animated.View style={[styles.wrap, { opacity: fade }]} pointerEvents="auto">
      <View style={styles.center}>
        <Animated.View style={[styles.logoBox, SHADOW.elevated, { transform: [{ scale }] }]}>
          <Image source={require('../../assets/icon.png')} style={styles.logoImg} resizeMode="contain" />
        </Animated.View>
        <Animated.View style={{ alignItems: 'center', marginTop: 18, transform: [{ scale }] }}>
          <Text style={styles.title}>
            Health<Text style={{ color: COLORS.accent }}>Sphere</Text>
          </Text>
          <Text style={styles.sub}>Unified Clinical EHR &amp; AI Health Intelligence</Text>
        </Animated.View>
      </View>
      <View style={styles.footer}>
        <View style={styles.pill}>
          <View style={styles.dot} />
          <Text style={styles.pillText}>Encrypted End-to-End • Live Cloud</Text>
        </View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 999,
    backgroundColor: COLORS.bgAuth,
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 48,
  },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  logoBox: {
    width: 96,
    height: 96,
    borderRadius: 24,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.primary,
  },
  logoImg: { width: '100%', height: '100%' },
  title: { fontSize: 30, fontWeight: '800', color: COLORS.ink, letterSpacing: -0.6 },
  sub: { fontSize: 13, color: COLORS.muted, marginTop: 5 },
  footer: { alignItems: 'center' },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
  },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: COLORS.success },
  pillText: { fontSize: 11.5, fontWeight: '600', color: COLORS.inkSecondary },
});
