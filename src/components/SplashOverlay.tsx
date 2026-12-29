import React, { useEffect, useRef } from 'react';
import { Animated, Image, StyleSheet, Text, View } from 'react-native';
import { COLORS, SHADOW } from '../theme/theme';

export default function SplashOverlay({ onFinish }: { onFinish: () => void }) {
  const fade = useRef(new Animated.Value(1)).current;
  const scale = useRef(new Animated.Value(0.9)).current;

  useEffect(() => {
    Animated.spring(scale, { toValue: 1, tension: 65, friction: 8, useNativeDriver: true }).start();
    const timer = setTimeout(() => {
      Animated.timing(fade, { toValue: 0, duration: 240, useNativeDriver: true }).start(() => onFinish());
    }, 800);
    return () => clearTimeout(timer);
  }, [fade, onFinish, scale]);

  return (
    <Animated.View style={[styles.wrap, { opacity: fade }]} pointerEvents="auto">
      <View style={styles.center}>
        <Animated.View style={[styles.logoBox, SHADOW.card, { transform: [{ scale }] }]}>
          <Image source={require('../../assets/icon.png')} style={styles.logoImg} resizeMode="contain" />
        </Animated.View>
        <Animated.Text style={[styles.title, { transform: [{ scale }] }]}>
          Health<Text style={{ color: COLORS.primary }}>Sphere</Text>
        </Animated.Text>
        <Text style={styles.sub}>Personal Health Intelligence</Text>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 999,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: { alignItems: 'center' },
  logoBox: { width: 88, height: 88, borderRadius: 24, overflow: 'hidden', backgroundColor: COLORS.primary },
  logoImg: { width: '100%', height: '100%' },
  title: { fontSize: 28, fontWeight: '800', color: COLORS.ink, letterSpacing: -0.6, marginTop: 16 },
  sub: { fontSize: 13, color: COLORS.muted, marginTop: 4, fontWeight: '500' },
});
