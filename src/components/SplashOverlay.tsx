import React, { useEffect, useRef } from 'react';
import { Animated, Image, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { COLORS, GRADIENTS } from '../theme/theme';

export default function SplashOverlay({ onFinish }: { onFinish: () => void }) {
  const fade = useRef(new Animated.Value(1)).current;
  const scale = useRef(new Animated.Value(0.84)).current;
  const pulse = useRef(new Animated.Value(0.95)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(scale, {
        toValue: 1,
        tension: 48,
        friction: 7,
        useNativeDriver: true,
      }),
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulse, { toValue: 1.09, duration: 750, useNativeDriver: true }),
          Animated.timing(pulse, { toValue: 0.96, duration: 750, useNativeDriver: true }),
        ]),
      ),
    ]).start();

    const timer = setTimeout(() => {
      Animated.timing(fade, {
        toValue: 0,
        duration: 420,
        useNativeDriver: true,
      }).start(() => onFinish());
    }, 1550);

    return () => clearTimeout(timer);
  }, [fade, onFinish, pulse, scale]);

  return (
    <Animated.View style={[styles.wrap, { opacity: fade }]} pointerEvents="auto">
      <LinearGradient colors={GRADIENTS.hero} style={styles.grad}>
        <View style={styles.center}>
          <Animated.View style={[styles.ringOuter, { transform: [{ scale: pulse }] }]} />
          <Animated.View style={[styles.logoFrame, { transform: [{ scale }] }]}>
            <Image
              source={require('../../assets/icon.png')}
              style={styles.logoImg}
              resizeMode="contain"
            />
          </Animated.View>
          <Animated.View style={{ alignItems: 'center', marginTop: 22, transform: [{ scale }] }}>
            <Text style={styles.title}>
              Health<Text style={styles.titleAccent}>Sphere</Text>
            </Text>
            <Text style={styles.tagline}>UNIFIED AI HEALTH INTELLIGENCE</Text>
          </Animated.View>
        </View>
        <View style={styles.bottom}>
          <View style={styles.liveDotRow}>
            <View style={styles.dot} />
            <Text style={styles.liveText}>UBIT • University of Karachi • Live Cloud</Text>
          </View>
        </View>
      </LinearGradient>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { ...StyleSheet.absoluteFillObject, zIndex: 999 },
  grad: { flex: 1, justifyContent: 'space-between', alignItems: 'center', paddingVertical: 54 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  ringOuter: {
    position: 'absolute',
    width: 196,
    height: 196,
    borderRadius: 98,
    borderWidth: 1.5,
    borderColor: 'rgba(45, 212, 191, 0.35)',
    backgroundColor: 'rgba(45, 212, 191, 0.08)',
  },
  logoFrame: {
    width: 124,
    height: 124,
    borderRadius: 34,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: 'rgba(94, 234, 212, 0.55)',
    shadowColor: '#2DD4BF',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.35,
    shadowRadius: 24,
    elevation: 14,
  },
  logoImg: { width: '100%', height: '100%' },
  title: { fontSize: 34, fontWeight: '900', color: '#FFFFFF', letterSpacing: -0.6 },
  titleAccent: { color: COLORS.accent },
  tagline: { fontSize: 11, fontWeight: '700', color: COLORS.primaryLight, letterSpacing: 2.4, marginTop: 6 },
  bottom: { alignItems: 'center' },
  liveDotRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(255,255,255,0.08)',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
  },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: COLORS.accent },
  liveText: { color: COLORS.primaryLight, fontSize: 11.5, fontWeight: '600' },
});
