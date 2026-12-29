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
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../contexts/AuthContext';
import { authApi } from '../api/endpoints';
import { COLORS } from '../theme/theme';
import { useResponsive } from '../theme/responsive';
import { ActionButton, BannerAlert, FilledInput } from '../components/UI';

const DEMO_ACCOUNTS = [
  { label: 'Patient', email: 'patient@demo.com', pass: 'demo123' },
  { label: 'Doctor (AKUH)', email: 'dr.abdul.baqi@healthsphere.pk', pass: 'HealthSphere@2026' },
  { label: 'Admin', email: 'ops.admin@healthsphere.pk', pass: 'HealthSphere@2026' },
];

const GENDERS = ['Male', 'Female', 'Other'] as const;

/** Modern full-screen native mobile Auth experience (Apple Health / One Medical standard) */
export default function LoginScreen() {
  const { login, register } = useAuth();
  const { isTablet } = useResponsive();

  const [view, setView] = useState<'login' | 'register' | 'forgot'>('login');
  const [role, setRole] = useState<'patient' | 'clinician'>('patient');
  const [showDemo, setShowDemo] = useState(false);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [showConfirmPass, setShowConfirmPass] = useState(false);

  const [fullName, setFullName] = useState('');
  const [city, setCity] = useState('Karachi');
  const [dob, setDob] = useState('1996-05-15');
  const [gender, setGender] = useState<string>('Male');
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
      const msg = err?.response?.data?.message || err?.message || 'Invalid email or password.';
      setError(Array.isArray(msg) ? msg.join(' ') : String(msg));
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
      setError('Please fill in all required fields to continue.');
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
      const msg = err?.response?.data?.message || err?.message || 'Unable to create account.';
      setError(Array.isArray(msg) ? msg.join(' ') : String(msg));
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
      const msg = err?.response?.data?.message || err?.message || 'Could not process request.';
      setError(Array.isArray(msg) ? msg.join(' ') : String(msg));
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
      setError(err?.response?.data?.message || 'Unable to sign in.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={[styles.container, isTablet && { maxWidth: 440 }]}>
            {/* Clean Native Brand Header */}
            <View style={styles.topRow}>
              <Image source={require('../../assets/icon.png')} style={styles.logo} />
              <Text style={styles.brand}>
                Health<Text style={{ color: COLORS.primary }}>Sphere</Text>
              </Text>
            </View>

            {view === 'forgot' ? (
              <TouchableOpacity onPress={() => switchView('login')} style={styles.backBtn}>
                <Ionicons name="arrow-back" size={18} color={COLORS.primary} />
                <Text style={styles.backTxt}>Back to Sign In</Text>
              </TouchableOpacity>
            ) : (
              <View style={styles.segment}>
                <TouchableOpacity
                  onPress={() => switchView('login')}
                  style={[styles.segBtn, view === 'login' && styles.segBtnActive]}
                >
                  <Text style={[styles.segTxt, view === 'login' && styles.segTxtActive]}>Sign In</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => switchView('register')}
                  style={[styles.segBtn, view === 'register' && styles.segBtnActive]}
                >
                  <Text style={[styles.segTxt, view === 'register' && styles.segTxtActive]}>Create Account</Text>
                </TouchableOpacity>
              </View>
            )}

            <Text style={styles.headline}>
              {view === 'login'
                ? 'Welcome back'
                : view === 'register'
                  ? 'Create your account'
                  : 'Reset password'}
            </Text>
            <Text style={styles.sub}>
              {view === 'login'
                ? 'Access your medical records, bilingual AI guidance, and verified doctors.'
                : view === 'register'
                  ? 'Join as a patient or clinician in seconds.'
                  : 'We will send recovery instructions to your registered email.'}
            </Text>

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
                <ActionButton title="Send Reset Link" onPress={handleForgot} loading={busy} style={{ marginTop: 6 }} />
              </>
            ) : (
              <>
                {view === 'register' && (
                  <>
                    <Text style={styles.roleLbl}>I am registering as</Text>
                    <View style={styles.roleRow}>
                      {(['patient', 'clinician'] as const).map((r) => {
                        const active = role === r;
                        return (
                          <TouchableOpacity
                            key={r}
                            onPress={() => setRole(r)}
                            style={[styles.roleChip, active && styles.roleChipActive]}
                          >
                            <Ionicons
                              name={r === 'patient' ? 'person' : 'medkit'}
                              size={16}
                              color={active ? COLORS.primary : COLORS.muted}
                            />
                            <Text style={[styles.roleTxt, active && styles.roleTxtActive]}>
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

                    <FilledInput
                      label="City"
                      icon="location-outline"
                      value={city}
                      onChangeText={setCity}
                      placeholder="Karachi, Lahore, or Islamabad"
                    />

                    {role === 'patient' ? (
                      <>
                        <FilledInput
                          label="Date of Birth (YYYY-MM-DD)"
                          icon="calendar-outline"
                          value={dob}
                          onChangeText={setDob}
                          placeholder="1996-05-15"
                        />
                        <Text style={styles.roleLbl}>Gender</Text>
                        <View style={styles.roleRow}>
                          {GENDERS.map((g) => (
                            <TouchableOpacity
                              key={g}
                              onPress={() => setGender(g)}
                              style={[styles.roleChip, gender === g && styles.roleChipActive]}
                            >
                              <Text style={[styles.roleTxt, gender === g && styles.roleTxtActive]}>{g}</Text>
                            </TouchableOpacity>
                          ))}
                        </View>
                      </>
                    ) : (
                      <>
                        <FilledInput
                          label="Medical Specialty"
                          icon="medkit-outline"
                          value={specialty}
                          onChangeText={setSpecialty}
                          placeholder="e.g. Cardiology"
                        />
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
                      <Ionicons name={showPass ? 'eye-off-outline' : 'eye-outline'} size={19} color={COLORS.muted} />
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
                        <Ionicons name={showConfirmPass ? 'eye-off-outline' : 'eye-outline'} size={19} color={COLORS.muted} />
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
                  onPress={view === 'login' ? handleLogin : handleRegister}
                  loading={busy}
                  style={{ marginTop: 8 }}
                />

                {view === 'login' && (
                  <View style={styles.demoWrap}>
                    <TouchableOpacity onPress={() => setShowDemo(!showDemo)} style={styles.demoToggle}>
                      <Text style={styles.demoToggleTxt}>
                        {showDemo ? 'Hide demo accounts' : 'Explore with a demo account'}
                      </Text>
                      <Ionicons name={showDemo ? 'chevron-up' : 'chevron-down'} size={15} color={COLORS.muted} />
                    </TouchableOpacity>
                    {showDemo && (
                      <View style={styles.demoRow}>
                        {DEMO_ACCOUNTS.map((acc) => (
                          <TouchableOpacity
                            key={acc.email}
                            disabled={busy}
                            onPress={() => quickLogin(acc.email, acc.pass)}
                            style={styles.demoPill}
                          >
                            <Text style={styles.demoPillTxt}>{acc.label}</Text>
                          </TouchableOpacity>
                        ))}
                      </View>
                    )}
                  </View>
                )}
              </>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.surface },
  flex: { flex: 1 },
  scroll: { flexGrow: 1, paddingHorizontal: 24, paddingTop: 28, paddingBottom: 36 },
  container: { width: '100%', alignSelf: 'center' },
  topRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 26 },
  logo: { width: 42, height: 42, borderRadius: 12 },
  brand: { fontSize: 22, fontWeight: '800', color: COLORS.ink, letterSpacing: -0.5 },
  segment: {
    flexDirection: 'row',
    backgroundColor: COLORS.surfaceInput,
    borderRadius: 14,
    padding: 4,
    marginBottom: 24,
  },
  segBtn: { flex: 1, paddingVertical: 10, borderRadius: 11, alignItems: 'center' },
  segBtnActive: { backgroundColor: COLORS.surface },
  segTxt: { fontSize: 13.5, fontWeight: '700', color: COLORS.muted },
  segTxtActive: { color: COLORS.ink },
  backBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 20 },
  backTxt: { fontSize: 14, fontWeight: '700', color: COLORS.primary },
  headline: { fontSize: 28, fontWeight: '800', color: COLORS.ink, letterSpacing: -0.6 },
  sub: { fontSize: 14.5, color: COLORS.muted, marginTop: 6, marginBottom: 24, lineHeight: 21 },
  roleLbl: { fontSize: 12.5, fontWeight: '700', color: COLORS.inkSecondary, marginBottom: 8, marginLeft: 2 },
  roleRow: { flexDirection: 'row', gap: 10, marginBottom: 14 },
  roleChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingVertical: 11,
    borderRadius: 14,
    backgroundColor: COLORS.surfaceInput,
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  roleChipActive: { backgroundColor: COLORS.primarySoft, borderColor: COLORS.primary },
  roleTxt: { fontSize: 13.5, fontWeight: '700', color: COLORS.muted },
  roleTxtActive: { color: COLORS.primary },
  forgotBtn: { alignSelf: 'flex-end', marginTop: -4, marginBottom: 14 },
  forgotTxt: { fontSize: 13, fontWeight: '700', color: COLORS.primary },
  demoWrap: { marginTop: 26, alignItems: 'center' },
  demoToggle: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingVertical: 6 },
  demoToggleTxt: { fontSize: 13, fontWeight: '600', color: COLORS.muted },
  demoRow: { flexDirection: 'row', gap: 8, marginTop: 10, width: '100%' },
  demoPill: {
    flex: 1,
    backgroundColor: COLORS.primarySoft,
    paddingVertical: 10,
    borderRadius: 12,
    alignItems: 'center',
  },
  demoPillTxt: { fontSize: 12, fontWeight: '700', color: COLORS.primary },
});
