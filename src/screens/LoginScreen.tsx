import React, { useState } from 'react';
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../contexts/AuthContext';
import { authApi } from '../api/endpoints';
import { COLORS, SHADOW } from '../theme/theme';
import { useResponsive } from '../theme/responsive';
import { ActionButton, BannerAlert, FilledInput } from '../components/UI';

const DEMO_ACCOUNTS = [
  {
    label: 'Patient',
    sub: 'Personal Health Vault',
    icon: 'person' as const,
    email: 'patient@demo.com',
    pass: 'demo123',
  },
  {
    label: 'Doctor (AKUH)',
    sub: 'Cardiology Practice',
    icon: 'medkit' as const,
    email: 'dr.abdul.baqi@healthsphere.pk',
    pass: 'HealthSphere@2026',
  },
  {
    label: 'Admin',
    sub: 'Network Governance',
    icon: 'shield-checkmark' as const,
    email: 'ops.admin@healthsphere.pk',
    pass: 'HealthSphere@2026',
  },
];

const GENDERS = ['Male', 'Female', 'Other'] as const;

function friendlyError(err: any, fallback: string): string {
  const raw = err?.response?.data?.message || err?.message || '';
  if (String(raw).toLowerCase().includes('network error')) {
    return 'Unable to reach HealthSphere servers. Please check your internet connection and try again.';
  }
  if (Array.isArray(raw)) return raw.join(' ');
  return String(raw || fallback);
}

export default function LoginScreen() {
  const { login, register } = useAuth();
  const { isTablet } = useResponsive();

  const [view, setView] = useState<'login' | 'register' | 'forgot'>('login');
  const [role, setRole] = useState<'patient' | 'clinician'>('patient');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [showConfirmPass, setShowConfirmPass] = useState(false);

  const [fullName, setFullName] = useState('');
  const [city, setCity] = useState('');
  const [dob, setDob] = useState('');
  const [gender, setGender] = useState<string>('');
  const [specialty, setSpecialty] = useState('');
  const [facilityName, setFacilityName] = useState('');

  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  const switchView = (next: 'login' | 'register' | 'forgot') => {
    setError('');
    setNotice('');
    setView(next);
  };

  const handleLogin = async () => {
    if (!email.trim() || !password.trim()) {
      setError('Please enter both your email address and password.');
      return;
    }
    setError('');
    setBusy(true);
    try {
      await login(email.trim(), password);
    } catch (err: any) {
      setError(friendlyError(err, 'Invalid email or password.'));
    } finally {
      setBusy(false);
    }
  };

  const handleRegister = async () => {
    const missingProfile =
      role === 'patient'
        ? !dob.trim() || !gender.trim()
        : !specialty.trim() || !facilityName.trim();

    if (!fullName.trim() || !email.trim() || !password.trim() || !confirmPassword.trim() || missingProfile) {
      setError('Please complete all required fields to create your account.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setError('');
    setBusy(true);
    try {
      await register({
        email: email.trim(),
        password,
        role,
        fullName: fullName.trim(),
        city: city.trim() || 'Karachi',
        ...(role === 'patient'
          ? { dob: dob.trim(), gender }
          : { specialty: specialty.trim(), facilityName: facilityName.trim() }),
      });
    } catch (err: any) {
      setError(friendlyError(err, 'Unable to create account.'));
    } finally {
      setBusy(false);
    }
  };

  const handleForgot = async () => {
    if (!email.trim()) {
      setError('Please enter your account email address.');
      return;
    }
    setError('');
    setNotice('');
    setBusy(true);
    try {
      await authApi.forgotPassword(email.trim());
      setNotice('If an account exists for this email, password reset instructions have been sent.');
    } catch (err: any) {
      setError(friendlyError(err, 'Could not process reset request.'));
    } finally {
      setBusy(false);
    }
  };

  const quickLogin = async (accEmail: string, accPass: string) => {
    setEmail(accEmail);
    setPassword(accPass);
    setError('');
    setBusy(true);
    try {
      await login(accEmail, accPass);
    } catch (err: any) {
      setError(friendlyError(err, 'Unable to sign in with demo account.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.root}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Signature Deep Emerald-Teal Curved Brand Header */}
          <LinearGradient
            colors={[COLORS.primaryDeep, COLORS.primaryDark, COLORS.primary]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.heroBand}
          >
            <SafeAreaView edges={['top']}>
              <View style={[styles.heroInner, isTablet && { maxWidth: 460 }]}>
                <View style={styles.brandRow}>
                  <View style={styles.logoFrame}>
                    <Image source={require('../../assets/icon.png')} style={styles.logo} />
                  </View>
                  <View>
                    <Text style={styles.brand}>
                      Health<Text style={{ color: '#5EEAD4' }}>Sphere</Text>
                    </Text>
                    <Text style={styles.brandTag}>Unified AI Health Intelligence</Text>
                  </View>
                </View>
                <Text style={styles.heroTitle}>
                  {view === 'login'
                    ? 'Welcome back'
                    : view === 'register'
                      ? 'Create your account'
                      : 'Reset your password'}
                </Text>
                <Text style={styles.heroSub}>
                  {view === 'login'
                    ? 'Access your clinical records, bilingual AI guidance, and verified specialists.'
                    : view === 'register'
                      ? 'Join Pakistan’s connected health platform as a patient or clinician.'
                      : 'Enter your registered email to receive recovery instructions.'}
                </Text>
              </View>
            </SafeAreaView>
          </LinearGradient>

          {/* Elevated Form Sheet */}
          <View style={[styles.sheetWrap, isTablet && { maxWidth: 460 }]}>
            <View style={[styles.card, SHADOW.card]}>
              {view === 'forgot' ? (
                <TouchableOpacity onPress={() => switchView('login')} style={styles.backBtn}>
                  <Ionicons name="arrow-back" size={17} color={COLORS.primary} />
                  <Text style={styles.backTxt}>Back to Sign In</Text>
                </TouchableOpacity>
              ) : (
                <View style={styles.segment}>
                  <TouchableOpacity
                    onPress={() => switchView('login')}
                    style={[styles.segBtn, view === 'login' && [styles.segBtnActive, SHADOW.soft]]}
                  >
                    <Text style={[styles.segTxt, view === 'login' && styles.segTxtActive]}>Sign In</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => switchView('register')}
                    style={[styles.segBtn, view === 'register' && [styles.segBtnActive, SHADOW.soft]]}
                  >
                    <Text style={[styles.segTxt, view === 'register' && styles.segTxtActive]}>Create Account</Text>
                  </TouchableOpacity>
                </View>
              )}

              {error ? <BannerAlert message={error} tone="rose" /> : null}
              {notice ? <BannerAlert message={notice} tone="emerald" /> : null}

              {view === 'forgot' ? (
                <>
                  <FilledInput
                    label="Email Address"
                    icon="mail-outline"
                    value={email}
                    onChangeText={setEmail}
                    autoCapitalize="none"
                    keyboardType="email-address"
                    placeholder="you@example.com"
                  />
                  <ActionButton title="Send Reset Link" icon="send-outline" onPress={handleForgot} loading={busy} style={{ marginTop: 4 }} />
                </>
              ) : (
                <>
                  {view === 'register' && (
                    <>
                      <Text style={styles.fieldLbl}>Account Type</Text>
                      <View style={styles.segmentSm}>
                        {(['patient', 'clinician'] as const).map((r) => {
                          const active = role === r;
                          return (
                            <TouchableOpacity
                              key={r}
                              onPress={() => setRole(r)}
                              style={[styles.segSmBtn, active && [styles.segBtnActive, SHADOW.soft]]}
                            >
                              <Ionicons
                                name={r === 'patient' ? 'person-outline' : 'medkit-outline'}
                                size={15}
                                color={active ? COLORS.primary : COLORS.muted}
                              />
                              <Text style={[styles.segSmTxt, active && styles.segSmTxtActive]}>
                                {r === 'patient' ? 'Patient' : 'Doctor'}
                              </Text>
                            </TouchableOpacity>
                          );
                        })}
                      </View>

                      <FilledInput
                        label="Full Name"
                        icon="person-outline"
                        value={fullName}
                        onChangeText={setFullName}
                        placeholder={role === 'patient' ? 'e.g. Hamza Qureshi' : 'e.g. Dr. Sana Tariq'}
                      />

                      {role === 'patient' ? (
                        <>
                          <View style={styles.twoCol}>
                            <FilledInput
                              label="City"
                              icon="location-outline"
                              value={city}
                              onChangeText={setCity}
                              placeholder="Karachi"
                              containerStyle={{ flex: 1 }}
                            />
                            <FilledInput
                              label="Date of Birth"
                              icon="calendar-outline"
                              value={dob}
                              onChangeText={setDob}
                              placeholder="YYYY-MM-DD"
                              containerStyle={{ flex: 1 }}
                            />
                          </View>
                          <Text style={styles.fieldLbl}>Gender</Text>
                          <View style={styles.segmentSm}>
                            {GENDERS.map((g) => {
                              const active = gender === g;
                              return (
                                <TouchableOpacity
                                  key={g}
                                  onPress={() => setGender(g)}
                                  style={[styles.segSmBtn, active && [styles.segBtnActive, SHADOW.soft]]}
                                >
                                  <Text style={[styles.segSmTxt, active && styles.segSmTxtActive]}>{g}</Text>
                                </TouchableOpacity>
                              );
                            })}
                          </View>
                        </>
                      ) : (
                        <>
                          <View style={styles.twoCol}>
                            <FilledInput
                              label="Specialty"
                              icon="medkit-outline"
                              value={specialty}
                              onChangeText={setSpecialty}
                              placeholder="Cardiology"
                              containerStyle={{ flex: 1 }}
                            />
                            <FilledInput
                              label="City"
                              icon="location-outline"
                              value={city}
                              onChangeText={setCity}
                              placeholder="Karachi"
                              containerStyle={{ flex: 1 }}
                            />
                          </View>
                          <FilledInput
                            label="Hospital or Clinic"
                            icon="business-outline"
                            value={facilityName}
                            onChangeText={setFacilityName}
                            placeholder="e.g. Aga Khan University Hospital"
                          />
                        </>
                      )}
                    </>
                  )}

                  <FilledInput
                    label="Email Address"
                    icon="mail-outline"
                    value={email}
                    onChangeText={setEmail}
                    autoCapitalize="none"
                    keyboardType="email-address"
                    placeholder="you@example.com"
                  />

                  <FilledInput
                    label="Password"
                    icon="lock-closed-outline"
                    value={password}
                    onChangeText={setPassword}
                    secureTextEntry={!showPass}
                    placeholder="Enter your password"
                    rightSlot={
                      <TouchableOpacity onPress={() => setShowPass(!showPass)} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                        <Ionicons name={showPass ? 'eye-off-outline' : 'eye-outline'} size={18} color={COLORS.muted} />
                      </TouchableOpacity>
                    }
                  />

                  {view === 'register' && (
                    <FilledInput
                      label="Confirm Password"
                      icon="lock-closed-outline"
                      value={confirmPassword}
                      onChangeText={setConfirmPassword}
                      secureTextEntry={!showConfirmPass}
                      placeholder="Re-enter your password"
                      rightSlot={
                        <TouchableOpacity onPress={() => setShowConfirmPass(!showConfirmPass)} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                          <Ionicons name={showConfirmPass ? 'eye-off-outline' : 'eye-outline'} size={18} color={COLORS.muted} />
                        </TouchableOpacity>
                      }
                    />
                  )}

                  {view === 'login' && (
                    <TouchableOpacity onPress={() => switchView('forgot')} style={styles.forgotBtn}>
                      <Text style={styles.forgotTxt}>Forgot password?</Text>
                    </TouchableOpacity>
                  )}

                  <ActionButton
                    title={view === 'login' ? 'Sign In' : 'Create Account'}
                    icon={view === 'login' ? 'log-in-outline' : 'person-add-outline'}
                    onPress={view === 'login' ? handleLogin : handleRegister}
                    loading={busy}
                    style={{ marginTop: 4 }}
                  />
                </>
              )}
            </View>

            {/* Quick Demo Portal Access (Clean & Clear) */}
            {view === 'login' && (
              <View style={styles.demoSection}>
                <View style={styles.demoDividerRow}>
                  <View style={styles.demoLine} />
                  <Text style={styles.demoHeader}>QUICK DEMO ACCESS</Text>
                  <View style={styles.demoLine} />
                </View>
                <View style={styles.demoGrid}>
                  {DEMO_ACCOUNTS.map((acc) => (
                    <TouchableOpacity
                      key={acc.email}
                      disabled={busy}
                      activeOpacity={0.8}
                      onPress={() => quickLogin(acc.email, acc.pass)}
                      style={[styles.demoCard, SHADOW.soft]}
                    >
                      <View style={styles.demoIcon}>
                        <Ionicons name={acc.icon} size={16} color={COLORS.primary} />
                      </View>
                      <Text style={styles.demoTitle} numberOfLines={1}>{acc.label}</Text>
                      <Text style={styles.demoSub} numberOfLines={1}>{acc.sub}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bg },
  flex: { flex: 1 },
  scroll: { flexGrow: 1, paddingBottom: 32 },
  heroBand: {
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 42,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  heroInner: { width: '100%', alignSelf: 'center' },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 11, marginBottom: 16 },
  logoFrame: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    overflow: 'hidden',
    padding: 2,
  },
  logo: { width: '100%', height: '100%', borderRadius: 10 },
  brand: { fontSize: 20, fontWeight: '800', color: '#FFFFFF', letterSpacing: -0.4 },
  brandTag: { fontSize: 11.5, color: 'rgba(255,255,255,0.75)', fontWeight: '600' },
  heroTitle: { fontSize: 26, fontWeight: '800', color: '#FFFFFF', letterSpacing: -0.5 },
  heroSub: { fontSize: 13.5, color: 'rgba(255,255,255,0.84)', marginTop: 4, lineHeight: 19 },
  sheetWrap: {
    width: '100%',
    alignSelf: 'center',
    paddingHorizontal: 16,
    marginTop: -24,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 18,
  },
  segment: {
    flexDirection: 'row',
    backgroundColor: COLORS.bg,
    borderRadius: 12,
    padding: 3,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  segBtn: { flex: 1, paddingVertical: 9, borderRadius: 9, alignItems: 'center' },
  segBtnActive: { backgroundColor: COLORS.surface },
  segTxt: { fontSize: 13.5, fontWeight: '700', color: COLORS.muted },
  segTxtActive: { color: COLORS.primary },
  segmentSm: {
    flexDirection: 'row',
    backgroundColor: COLORS.bg,
    borderRadius: 11,
    padding: 3,
    gap: 3,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  segSmBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 8,
    borderRadius: 8,
  },
  segSmTxt: { fontSize: 12.5, fontWeight: '700', color: COLORS.muted },
  segSmTxtActive: { color: COLORS.primary },
  twoCol: { flexDirection: 'row', gap: 10 },
  fieldLbl: { fontSize: 12, fontWeight: '700', color: COLORS.inkSecondary, marginBottom: 5, marginLeft: 2 },
  backBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 14 },
  backTxt: { fontSize: 13.5, fontWeight: '700', color: COLORS.primary },
  forgotBtn: { alignSelf: 'flex-end', marginTop: -4, marginBottom: 12 },
  forgotTxt: { fontSize: 12.5, fontWeight: '700', color: COLORS.primary },
  demoSection: { marginTop: 18 },
  demoDividerRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12 },
  demoLine: { flex: 1, height: 1, backgroundColor: COLORS.borderStrong },
  demoHeader: { fontSize: 10.5, fontWeight: '800', color: COLORS.muted, letterSpacing: 0.9 },
  demoGrid: { flexDirection: 'row', gap: 8 },
  demoCard: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingVertical: 11,
    paddingHorizontal: 8,
    alignItems: 'center',
  },
  demoIcon: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: COLORS.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  demoTitle: { fontSize: 12, fontWeight: '800', color: COLORS.ink },
  demoSub: { fontSize: 10, color: COLORS.muted, marginTop: 2, textAlign: 'center' },
});
