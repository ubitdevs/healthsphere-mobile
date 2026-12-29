import React, { useEffect, useRef } from 'react';
import { Animated, Image, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { COLORS, SHADOW } from '../theme/theme';

export default function SplashOverlay({ onFinish }: { onFinish: () => void }) {
  const fade = useRef(new Animated.Value(1)).current;
  const scale = useRef(new Animated.Value(0.88)).current;

  useEffect(() => {
    Animated.spring(scale, { toValue: 1, tension: 70, friction: 8, useNativeDriver: true }).start();
    const timer = setTimeout(() => {
      Animated.timing(fade, { toValue: 0, duration: 220, useNativeDriver: true }).start(() => onFinish());
    }, 650);
    return () => clearTimeout(timer);
  }, [fade, onFinish, scale]);

  return (
    <Animated.View style={[styles.wrap, { opacity: fade }]} pointerEvents="auto">
      <LinearGradient
        colors={[COLORS.primaryDeep, COLORS.primaryDark, COLORS.primary]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.grad}
      >
        <View style={styles.center}>
          <Animated.View style={[styles.logoRing, { transform: [{ scale }] }]}>
            <View style={[styles.logoBox, SHADOW.card]}>
              <Image source={require('../../assets/icon.png')} style={styles.logoImg} resizeMode="contain" />
            </View>
          </Animated.View>
          <Animated.Text style={[styles.title, { transform: [{ scale }] }]}>
            Health<Text style={{ color: '#5EEAD4' }}>Sphere</Text>
          </Animated.Text>
          <Text style={styles.sub}>Unified AI Health Intelligence</Text>
        </View>
      </LinearGradient>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 999,
  },
  grad: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: { alignItems: 'center' },
  logoRing: {
    padding: 8,
    borderRadius: 30,
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
  },
  logoBox: {
    width: 82,
    height: 82,
    borderRadius: 22,
    overflow: 'hidden',
    backgroundColor: '#FFFFFF',
  },
  logoImg: { width: '100%', height: '100%' },
  title: {
    fontSize: 30,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.6,
    marginTop: 18,
  },
  sub: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.78)',
    marginTop: 5,
    fontWeight: '600',
    letterSpacing: 0.3,
  },
});
