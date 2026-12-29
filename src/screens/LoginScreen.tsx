import React, { useState } from 'react';
import {
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../contexts/AuthContext';
import { COLORS, GRADIENTS, SHADOW } from '../theme/theme';
import { useResponsive } from '../theme/responsive';
import { PrimaryButton } from '../components/UI';

const QUICK_ACCOUNTS = [
  { label: 'Patient', sub: 'Ahmed Khan', email: 'patient@demo.com', pass: 'demo123', icon: 'person' as const, col: COLORS.primary },
  { label: 'AKUH Doc', sub: 'Dr. Abdul Baqi', email: 'dr.abdul.baqi@healthsphere.pk', pass: 'HealthSphere@2026', icon: 'medkit' as const, col: COLORS.info },
  { label: 'Admin', sub: 'Ops & Ledger', email: 'ops.admin@healthsphere.pk', pass: 'HealthSphere@2026', icon: 'shield-checkmark' as const, col: COLORS.purple },
];

export default function LoginScreen() {
  const { login, register } = useAuth();
  const { isTablet, horizontalPadding, fontScale } = useResponsive();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('patient@demo.com');
  const [password, setPassword] = useState('demo123');
  const [showPass, setShowPass] = useState(false);
  const [fullName, setFullName] = useState('');
  const [city, setCity] = useState('Karachi');
  const [busy, setBusy] = useState(false);

  const handleSubmit = async () => {
    if (!email.trim() || !password.trim()) {
      Alert.alert('Missing Fields', 'Please enter your email and password.');
      return;
    }
    setBusy(true);
    try {
      if (mode === 'login') {
        await login(email, password);
      } else {
        if (!fullName.trim()) {
          Alert.alert('Missing Name', 'Please enter your full name.');
          setBusy(false);
          return;
        }
        await register({
          email: email.trim(),
          password,
          fullName: fullName.trim(),
          city: city.trim() || 'Karachi',
          gender: 'Male',
          dob: '1995-05-15',
        });
      }
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.message || 'Unable to authenticate';
      Alert.alert('Authentication Error', Array.isArray(msg) ? msg.join('\n') : String(msg));
    } finally {
      setBusy(false);
    }
  };

  return (
    <LinearGradient colors={GRADIENTS.hero} style={styles.flex}>
      <SafeAreaView style={styles.flex}>
        <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView
            contentContainerStyle={[styles.scroll, { paddingHorizontal: horizontalPadding }]}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <View style={[styles.container, isTablet && { maxWidth: 460 }]}>
              {/* Brand Emblem */}
              <View style={styles.brandBlock}>
                <View style={[styles.logoWrap, SHADOW.elevated]}>
                  <Image source={require('../../assets/icon.png')} style={styles.logoImg} />
                </View>
                <Text style={[styles.brandTitle, { fontSize: fontScale(30) }]}>
                  Health<Text style={{ color: COLORS.accent }}>Sphere</Text>
                </Text>
                <Text style={styles.brandSub}>
                  AI Health Intelligence • Longitudinal EHR • Smart Care
                </Text>
              </View>

              {/* Auth Surface Card */}
              <View style={[styles.card, SHADOW.elevated]}>
                <View style={styles.modeSwitch}>
                  {(['login', 'register'] as const).map((m) => (
                    <TouchableOpacity
                      key={m}
                      onPress={() => setMode(m)}
                      style={[styles.modeBtn, mode === m && styles.modeBtnActive]}
                    >
                      <Text style={[styles.modeText, mode === m && styles.modeTextActive]}>
                        {m === 'login' ? 'Sign In' : 'Create Account'}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>

                {mode === 'register' && (
                  <>
                    <Text style={styles.label}>Full Name</Text>
                    <View style={styles.inputRow}>
                      <Ionicons name="person-outline" size={18} color={COLORS.muted} />
                      <TextInput
                        value={fullName}
                        onChangeText={setFullName}
                        placeholder="e.g. Hamza Qureshi"
                        placeholderTextColor={COLORS.muted}
                        style={styles.inputInner}
                      />
                    </View>
                    <Text style={styles.label}>City</Text>
                    <View style={styles.inputRow}>
                      <Ionicons name="location-outline" size={18} color={COLORS.muted} />
                      <TextInput
                        value={city}
                        onChangeText={setCity}
                        placeholder="Karachi / Lahore / Islamabad"
                        placeholderTextColor={COLORS.muted}
                        style={styles.inputInner}
                      />
                    </View>
                  </>
                )}

                <Text style={styles.label}>Email Address</Text>
                <View style={styles.inputRow}>
                  <Ionicons name="mail-outline" size={18} color={COLORS.muted} />
                  <TextInput
                    value={email}
                    onChangeText={setEmail}
                    autoCapitalize="none"
                    keyboardType="email-address"
                    placeholder="name@healthsphere.pk"
                    placeholderTextColor={COLORS.muted}
                    style={styles.inputInner}
                  />
                </View>

                <Text style={styles.label}>Password</Text>
                <View style={styles.inputRow}>
                  <Ionicons name="lock-closed-outline" size={18} color={COLORS.muted} />
                  <TextInput
                    value={password}
                    onChangeText={setPassword}
                    secureTextEntry={!showPass}
                    placeholder="••••••••"
                    placeholderTextColor={COLORS.muted}
                    style={styles.inputInner}
                  />
                  <TouchableOpacity onPress={() => setShowPass(!showPass)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                    <Ionicons name={showPass ? 'eye-off-outline' : 'eye-outline'} size={19} color={COLORS.muted} />
                  </TouchableOpacity>
                </View>

                <PrimaryButton
                  title={mode === 'login' ? 'Sign In' : 'Create Live Account'}
                  icon={mode === 'login' ? 'arrow-forward' : 'person-add'}
                  onPress={handleSubmit}
                  loading={busy}
                  style={{ marginTop: 18 }}
                />

                {mode === 'login' && (
                  <View style={styles.quickBox}>
                    <Text style={styles.quickHeading}>Quick Switch — Live Cloud Accounts</Text>
                    <View style={styles.quickRow}>
                      {QUICK_ACCOUNTS.map((acc) => {
                        const selected = email === acc.email;
                        return (
                          <TouchableOpacity
                            key={acc.email}
                            onPress={() => {
                              setEmail(acc.email);
                              setPassword(acc.pass);
                            }}
                            style={[styles.quickPill, selected && { borderColor: acc.col, backgroundColor: `${acc.col}12` }]}
                          >
                            <View style={[styles.quickIcon, { backgroundColor: `${acc.col}1A` }]}>
                              <Ionicons name={acc.icon} size={15} color={acc.col} />
                            </View>
                            <Text style={[styles.quickLabel, { color: acc.col }]}>{acc.label}</Text>
                            <Text style={styles.quickSub} numberOfLines={1}>{acc.sub}</Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  </View>
                )}
              </View>

              <View style={styles.footerBadge}>
                <View style={styles.liveDot} />
                <Text style={styles.footerNote}>Live Cloud • Railway API &amp; Neon PostgreSQL • UBIT 2026</Text>
              </View>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  scroll: { flexGrow: 1, justifyContent: 'center', paddingVertical: 24 },
  container: { width: '100%', alignSelf: 'center' },
  brandBlock: { alignItems: 'center', marginBottom: 22 },
  logoWrap: {
    width: 78,
    height: 78,
    borderRadius: 24,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: 'rgba(94, 234, 212, 0.5)',
    marginBottom: 12,
  },
  logoImg: { width: '100%', height: '100%' },
  brandTitle: { fontWeight: '900', color: '#FFFFFF', letterSpacing: -0.6 },
  brandSub: { color: COLORS.primaryLight, fontSize: 12, textAlign: 'center', marginTop: 4, opacity: 0.9 },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 28,
    padding: 22,
  },
  modeSwitch: {
    flexDirection: 'row',
    backgroundColor: COLORS.bg,
    borderRadius: 14,
    padding: 4,
    marginBottom: 14,
  },
  modeBtn: { flex: 1, paddingVertical: 10, borderRadius: 11, alignItems: 'center' },
  modeBtnActive: { backgroundColor: COLORS.surface },
  modeText: { fontSize: 13, fontWeight: '700', color: COLORS.muted },
  modeTextActive: { color: COLORS.primary, fontWeight: '800' },
  label: { fontSize: 12, fontWeight: '700', color: COLORS.inkSecondary, marginTop: 12, marginBottom: 6 },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1.2,
    borderColor: COLORS.border,
    borderRadius: 14,
    paddingHorizontal: 14,
    backgroundColor: COLORS.surfaceAlt,
  },
  inputInner: { flex: 1, paddingVertical: 12, fontSize: 14.5, color: COLORS.ink },
  quickBox: { marginTop: 20, paddingTop: 16, borderTopWidth: 1, borderTopColor: COLORS.borderLight },
  quickHeading: { fontSize: 10.5, fontWeight: '800', color: COLORS.muted, textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: 10, textAlign: 'center' },
  quickRow: { flexDirection: 'row', gap: 8 },
  quickPill: {
    flex: 1,
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1.2,
    borderColor: COLORS.border,
    borderRadius: 16,
    paddingVertical: 10,
    paddingHorizontal: 6,
    alignItems: 'center',
  },
  quickIcon: { width: 30, height: 30, borderRadius: 10, alignItems: 'center', justifyContent: 'center', marginBottom: 5 },
  quickLabel: { fontSize: 11.5, fontWeight: '800' },
  quickSub: { fontSize: 9.5, color: COLORS.muted, marginTop: 2 },
  footerBadge: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, marginTop: 20 },
  liveDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: COLORS.accent },
  footerNote: { color: 'rgba(204,251,241,0.8)', fontSize: 11, fontWeight: '600' },
});
