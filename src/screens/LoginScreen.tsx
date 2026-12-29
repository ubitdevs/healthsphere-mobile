import React, { useState } from 'react';
import {
  Alert,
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
import { COLORS, SHADOW } from '../theme/theme';
import { useResponsive } from '../theme/responsive';
import { PrimaryButton } from '../components/UI';

const QUICK_ACCOUNTS = [
  { label: 'Patient', sub: 'Ahmed Khan', email: 'patient@demo.com', pass: 'demo123', icon: 'person-outline' as const },
  { label: 'AKUH Doctor', sub: 'Dr. Abdul Baqi', email: 'dr.abdul.baqi@healthsphere.pk', pass: 'HealthSphere@2026', icon: 'medkit-outline' as const },
  { label: 'Admin', sub: 'Ops & Ledger', email: 'ops.admin@healthsphere.pk', pass: 'HealthSphere@2026', icon: 'shield-checkmark-outline' as const },
];

export default function LoginScreen() {
  const { login, register } = useAuth();
  const { isTablet, horizontalPadding, fontScale } = useResponsive();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('patient@demo.com');
  const [password, setPassword] = useState('demo123');
  const [fullName, setFullName] = useState('');
  const [city, setCity] = useState('Karachi');
  const [busy, setBusy] = useState(false);

  const handleSubmit = async () => {
    if (!email.trim() || !password.trim()) {
      Alert.alert('Missing fields', 'Please enter your email and password.');
      return;
    }
    setBusy(true);
    try {
      if (mode === 'login') {
        await login(email, password);
      } else {
        if (!fullName.trim()) {
          Alert.alert('Missing name', 'Please enter your full name.');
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
    <LinearGradient colors={[COLORS.primaryDark, COLORS.primary, '#0F172A']} style={styles.gradient}>
      <SafeAreaView style={styles.flex}>
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <ScrollView
            contentContainerStyle={[
              styles.scroll,
              { paddingHorizontal: horizontalPadding },
            ]}
            keyboardShouldPersistTaps="handled"
          >
            <View style={[styles.container, isTablet && { maxWidth: 480 }]}>
              {/* Brand Hero */}
              <View style={styles.brandBlock}>
                <View style={styles.logoCircle}>
                  <Ionicons name="pulse" size={30} color="#FFFFFF" />
                </View>
                <Text style={[styles.brandTitle, { fontSize: fontScale(30) }]}>HealthSphere</Text>
                <Text style={styles.brandSub}>
                  Unified AI Health Intelligence, EHR & Smart Specialist Care
                </Text>
              </View>

              {/* Auth Card */}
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
                    <TextInput
                      value={fullName}
                      onChangeText={setFullName}
                      placeholder="e.g. Hamza Qureshi"
                      placeholderTextColor={COLORS.muted}
                      style={styles.input}
                    />
                    <Text style={styles.label}>City</Text>
                    <TextInput
                      value={city}
                      onChangeText={setCity}
                      placeholder="Karachi / Lahore / Islamabad"
                      placeholderTextColor={COLORS.muted}
                      style={styles.input}
                    />
                  </>
                )}

                <Text style={styles.label}>Email Address</Text>
                <TextInput
                  value={email}
                  onChangeText={setEmail}
                  autoCapitalize="none"
                  keyboardType="email-address"
                  placeholder="name@healthsphere.pk"
                  placeholderTextColor={COLORS.muted}
                  style={styles.input}
                />

                <Text style={styles.label}>Password</Text>
                <TextInput
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry
                  placeholder="••••••••"
                  placeholderTextColor={COLORS.muted}
                  style={styles.input}
                />

                <PrimaryButton
                  title={mode === 'login' ? 'Sign In to HealthSphere' : 'Create Live Patient Account'}
                  onPress={handleSubmit}
                  loading={busy}
                  style={{ marginTop: 14 }}
                />

                {mode === 'login' && (
                  <View style={styles.quickBox}>
                    <Text style={styles.quickHeading}>1-Tap Live Cloud Accounts</Text>
                    <View style={styles.quickRow}>
                      {QUICK_ACCOUNTS.map((acc) => (
                        <TouchableOpacity
                          key={acc.email}
                          onPress={() => {
                            setEmail(acc.email);
                            setPassword(acc.pass);
                          }}
                          style={styles.quickPill}
                        >
                          <Ionicons name={acc.icon} size={16} color={COLORS.primary} />
                          <Text style={styles.quickLabel}>{acc.label}</Text>
                          <Text style={styles.quickSub} numberOfLines={1}>{acc.sub}</Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </View>
                )}
              </View>

              <Text style={styles.footerNote}>
                Connected Live to Railway API &amp; Neon PostgreSQL • UBIT FYP 2026
              </Text>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  gradient: { flex: 1 },
  scroll: { flexGrow: 1, justifyContent: 'center', paddingVertical: 28 },
  container: { width: '100%', alignSelf: 'center' },
  brandBlock: { alignItems: 'center', marginBottom: 22 },
  logoCircle: {
    width: 62,
    height: 62,
    borderRadius: 20,
    backgroundColor: 'rgba(20,184,166,0.25)',
    borderWidth: 1.5,
    borderColor: COLORS.accent,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  brandTitle: { fontWeight: '900', color: '#FFFFFF', letterSpacing: -0.5 },
  brandSub: { color: COLORS.primaryLight, fontSize: 13, textAlign: 'center', marginTop: 4 },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 24,
    padding: 20,
  },
  modeSwitch: {
    flexDirection: 'row',
    backgroundColor: COLORS.bg,
    borderRadius: 12,
    padding: 4,
    marginBottom: 14,
  },
  modeBtn: { flex: 1, paddingVertical: 9, borderRadius: 10, alignItems: 'center' },
  modeBtnActive: { backgroundColor: COLORS.surface },
  modeText: { fontSize: 13, fontWeight: '600', color: COLORS.muted },
  modeTextActive: { color: COLORS.primary, fontWeight: '800' },
  label: { fontSize: 12, fontWeight: '700', color: COLORS.inkSecondary, marginTop: 10, marginBottom: 5 },
  input: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14,
    color: COLORS.ink,
    backgroundColor: COLORS.surfaceAlt,
  },
  quickBox: { marginTop: 18, paddingTop: 14, borderTopWidth: 1, borderTopColor: COLORS.border },
  quickHeading: { fontSize: 11, fontWeight: '700', color: COLORS.muted, textTransform: 'uppercase', marginBottom: 10, textAlign: 'center' },
  quickRow: { flexDirection: 'row', gap: 8 },
  quickPill: {
    flex: 1,
    backgroundColor: COLORS.primarySoft,
    borderWidth: 1,
    borderColor: COLORS.primaryLight,
    borderRadius: 12,
    padding: 10,
    alignItems: 'center',
  },
  quickLabel: { fontSize: 12, fontWeight: '800', color: COLORS.primary, marginTop: 4 },
  quickSub: { fontSize: 10, color: COLORS.inkSecondary, marginTop: 2 },
  footerNote: { color: 'rgba(204,251,241,0.75)', fontSize: 11, textAlign: 'center', marginTop: 18 },
});
