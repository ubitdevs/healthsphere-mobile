import React, { useState } from 'react';
import {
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
import { COLORS, SHADOW } from '../theme/theme';
import { useResponsive } from '../theme/responsive';
import { InlineAlert, InputField, PrimaryButton } from '../components/UI';

const DEMO_ACCOUNTS = [
  { label: 'Patient', sub: 'Ahmed Khan', email: 'patient@demo.com', pass: 'demo123', icon: 'person-outline' as const },
  { label: 'Clinician', sub: 'Dr. Abdul Baqi', email: 'dr.abdul.baqi@healthsphere.pk', pass: 'HealthSphere@2026', icon: 'medkit-outline' as const },
  { label: 'Admin', sub: 'Ops & Ledger', email: 'ops.admin@healthsphere.pk', pass: 'HealthSphere@2026', icon: 'shield-checkmark-outline' as const },
];

const GENDERS = ['Male', 'Female', 'Other'] as const;

export default function LoginScreen() {
  const { login, register } = useAuth();
  const { isTablet, horizontalPadding } = useResponsive();

  const [view, setView] = useState<'login' | 'register' | 'forgot'>('login');
  const [role, setRole] = useState<'patient' | 'clinician'>('patient');

  // Shared auth fields
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [showConfirmPass, setShowConfirmPass] = useState(false);

  // Registration profile fields (exact parity with Web LoginPage.tsx)
  const [fullName, setFullName] = useState('');
  const [city, setCity] = useState('Karachi');
  const [dob, setDob] = useState('1996-05-15');
  const [gender, setGender] = useState<string>('Male');
  const [specialty, setSpecialty] = useState('');
  const [facilityName, setFacilityName] = useState('');

  // Status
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
      const msg = err?.response?.data?.message || err?.message || 'Unable to sign in.';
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
      setError('Please complete all required fields to create your account.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match. Please re-enter.');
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
      const msg = err?.response?.data?.message || err?.message || 'Registration failed.';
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
      const msg = err?.response?.data?.message || err?.message || 'Demo sign in failed.';
      setError(Array.isArray(msg) ? msg.join(' ') : String(msg));
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={[styles.scroll, { paddingHorizontal: horizontalPadding }]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={[styles.wrap, isTablet && { maxWidth: 460 }]}>
            {/* Exact Web AuthPageShell Brand Header */}
            <View style={styles.brandHeader}>
              <View style={styles.brandBadge}>
                <Ionicons name="pulse" size={22} color="#FFFFFF" />
              </View>
              <Text style={styles.brandWord}>
                Health<Text style={{ color: COLORS.accent }}>Sphere</Text>
              </Text>
            </View>

            {/* Clean Architectural White Surface Card (Exact mirror of Web Auth card) */}
            <View style={[styles.card, SHADOW.elevated]}>
              {view !== 'forgot' ? (
                <>
                  {/* Segmented Login / Register Tabs */}
                  <View style={styles.tabBar}>
                    <TouchableOpacity
                      onPress={() => switchView('login')}
                      style={[styles.tabBtn, view === 'login' && styles.tabBtnActive]}
                    >
                      <Text style={[styles.tabText, view === 'login' && styles.tabTextActive]}>Sign In</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => switchView('register')}
                      style={[styles.tabBtn, view === 'register' && styles.tabBtnActive]}
                    >
                      <Text style={[styles.tabText, view === 'register' && styles.tabTextActive]}>Create Account</Text>
                    </TouchableOpacity>
                  </View>

                  <Text style={styles.cardTitle}>
                    {view === 'login' ? 'Welcome back' : 'Create your account'}
                  </Text>
                  <Text style={styles.cardSub}>
                    {view === 'login'
                      ? 'Sign in to access your unified clinical records, AI care, and appointments.'
                      : 'Register as a patient or clinician to connect with Pakistan’s clinical network.'}
                  </Text>
                </>
              ) : (
                <>
                  <TouchableOpacity onPress={() => switchView('login')} style={styles.backLink}>
                    <Ionicons name="arrow-back" size={16} color={COLORS.primary} />
                    <Text style={styles.backLinkText}>Back to Sign In</Text>
                  </TouchableOpacity>
                  <Text style={styles.cardTitle}>Reset your password</Text>
                  <Text style={styles.cardSub}>
                    Enter your registered email and we will send password recovery instructions.
                  </Text>
                </>
              )}

              {error ? <InlineAlert message={error} tone="red" /> : null}
              {notice ? <InlineAlert message={notice} tone="green" /> : null}

              {view === 'forgot' ? (
                <>
                  <InputField
                    label="Email Address"
                    icon="mail-outline"
                    value={email}
                    onChangeText={setEmail}
                    autoCapitalize="none"
                    keyboardType="email-address"
                    placeholder="name@healthsphere.pk"
                  />
                  <PrimaryButton
                    title="Send Reset Instructions"
                    icon="send-outline"
                    onPress={handleForgot}
                    loading={busy}
                    style={{ marginTop: 4 }}
                  />
                </>
              ) : (
                <>
                  {view === 'register' && (
                    <>
                      {/* Role Selector (Patient vs Clinician — exact Web parity) */}
                      <Text style={styles.fieldLabel}>Account Type</Text>
                      <View style={styles.roleRow}>
                        {(['patient', 'clinician'] as const).map((r) => {
                          const active = role === r;
                          return (
                            <TouchableOpacity
                              key={r}
                              onPress={() => setRole(r)}
                              style={[styles.roleOption, active && styles.roleOptionActive]}
                            >
                              <Ionicons
                                name={r === 'patient' ? 'person-outline' : 'medkit-outline'}
                                size={16}
                                color={active ? COLORS.primary : COLORS.muted}
                              />
                              <Text style={[styles.roleOptionText, active && styles.roleOptionTextActive]}>
                                {r === 'patient' ? 'Patient' : 'Clinician'}
                              </Text>
                            </TouchableOpacity>
                          );
                        })}
                      </View>

                      <InputField
                        label="Full Name"
                        icon="person-outline"
                        value={fullName}
                        onChangeText={setFullName}
                        placeholder={role === 'patient' ? 'e.g. Hamza Qureshi' : 'e.g. Dr. Sana Tariq'}
                      />

                      <InputField
                        label="City"
                        icon="location-outline"
                        value={city}
                        onChangeText={setCity}
                        placeholder="Karachi / Lahore / Islamabad"
                      />

                      {role === 'patient' ? (
                        <>
                          <InputField
                            label="Date of Birth (YYYY-MM-DD)"
                            icon="calendar-outline"
                            value={dob}
                            onChangeText={setDob}
                            placeholder="1996-05-15"
                          />
                          <Text style={styles.fieldLabel}>Gender</Text>
                          <View style={styles.genderRow}>
                            {GENDERS.map((g) => (
                              <TouchableOpacity
                                key={g}
                                onPress={() => setGender(g)}
                                style={[styles.genderChip, gender === g && styles.genderChipActive]}
                              >
                                <Text style={[styles.genderText, gender === g && styles.genderTextActive]}>
                                  {g}
                                </Text>
                              </TouchableOpacity>
                            ))}
                          </View>
                        </>
                      ) : (
                        <>
                          <InputField
                            label="Medical Specialty"
                            icon="medkit-outline"
                            value={specialty}
                            onChangeText={setSpecialty}
                            placeholder="e.g. Cardiology, Dermatology"
                          />
                          <InputField
                            label="Hospital / Clinic Name"
                            icon="business-outline"
                            value={facilityName}
                            onChangeText={setFacilityName}
                            placeholder="e.g. Aga Khan University Hospital"
                          />
                        </>
                      )}
                    </>
                  )}

                  <InputField
                    label="Email Address"
                    icon="mail-outline"
                    value={email}
                    onChangeText={setEmail}
                    autoCapitalize="none"
                    keyboardType="email-address"
                    placeholder="name@healthsphere.pk"
                  />

                  <InputField
                    label="Password"
                    icon="lock-closed-outline"
                    value={password}
                    onChangeText={setPassword}
                    secureTextEntry={!showPass}
                    placeholder="Enter password"
                    rightSlot={
                      <TouchableOpacity onPress={() => setShowPass(!showPass)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                        <Ionicons name={showPass ? 'eye-off-outline' : 'eye-outline'} size={18} color={COLORS.muted} />
                      </TouchableOpacity>
                    }
                  />

                  {view === 'register' && (
                    <InputField
                      label="Confirm Password"
                      icon="lock-closed-outline"
                      value={confirmPassword}
                      onChangeText={setConfirmPassword}
                      secureTextEntry={!showConfirmPass}
                      placeholder="Re-enter password"
                      rightSlot={
                        <TouchableOpacity onPress={() => setShowConfirmPass(!showConfirmPass)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                          <Ionicons name={showConfirmPass ? 'eye-off-outline' : 'eye-outline'} size={18} color={COLORS.muted} />
                        </TouchableOpacity>
                      }
                    />
                  )}

                  {view === 'login' && (
                    <TouchableOpacity onPress={() => switchView('forgot')} style={styles.forgotLink}>
                      <Text style={styles.forgotText}>Forgot password?</Text>
                    </TouchableOpacity>
                  )}

                  <PrimaryButton
                    title={view === 'login' ? 'Sign In' : 'Create Account'}
                    icon={view === 'login' ? 'arrow-forward' : 'checkmark-circle-outline'}
                    onPress={view === 'login' ? handleLogin : handleRegister}
                    loading={busy}
                    style={{ marginTop: 6 }}
                  />

                  {view === 'login' && (
                    <View style={styles.demoSection}>
                      <Text style={styles.demoLabel}>One-tap live cloud demo accounts</Text>
                      <View style={styles.demoGrid}>
                        {DEMO_ACCOUNTS.map((acc) => (
                          <TouchableOpacity
                            key={acc.email}
                            disabled={busy}
                            onPress={() => quickLogin(acc.email, acc.pass)}
                            activeOpacity={0.75}
                            style={styles.demoBtn}
                          >
                            <Ionicons name={acc.icon} size={16} color={COLORS.primary} />
                            <Text style={styles.demoTitle}>{acc.label}</Text>
                            <Text style={styles.demoSub} numberOfLines={1}>{acc.sub}</Text>
                          </TouchableOpacity>
                        ))}
                      </View>
                    </View>
                  )}
                </>
              )}
            </View>

            <Text style={styles.legalNote}>
              Encrypted End-to-End • Patient-Controlled Consent • UBIT 2026
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bgAuth },
  flex: { flex: 1 },
  scroll: { flexGrow: 1, justifyContent: 'center', paddingVertical: 24 },
  wrap: { width: '100%', alignSelf: 'center' },
  brandHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    marginBottom: 18,
  },
  brandBadge: {
    width: 38,
    height: 38,
    borderRadius: 11,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandWord: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.ink,
    letterSpacing: -0.5,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 20,
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: COLORS.surfaceMuted,
    borderRadius: 12,
    padding: 4,
    marginBottom: 16,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 9,
    alignItems: 'center',
  },
  tabBtnActive: {
    backgroundColor: COLORS.surface,
    ...SHADOW.surface,
  },
  tabText: { fontSize: 13, fontWeight: '600', color: COLORS.muted },
  tabTextActive: { color: COLORS.ink, fontWeight: '700' },
  cardTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.ink,
    letterSpacing: -0.3,
  },
  cardSub: {
    fontSize: 13,
    color: COLORS.muted,
    marginTop: 4,
    marginBottom: 16,
    lineHeight: 19,
  },
  backLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 12,
  },
  backLinkText: { fontSize: 13, fontWeight: '600', color: COLORS.primary },
  fieldLabel: {
    fontSize: 12.5,
    fontWeight: '600',
    color: COLORS.inkSecondary,
    marginBottom: 6,
  },
  roleRow: { flexDirection: 'row', gap: 10, marginBottom: 12 },
  roleOption: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.borderInput,
    backgroundColor: COLORS.surfaceAlt,
  },
  roleOptionActive: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primarySoft,
  },
  roleOptionText: { fontSize: 13, fontWeight: '600', color: COLORS.muted },
  roleOptionTextActive: { color: COLORS.primary, fontWeight: '700' },
  genderRow: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  genderChip: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.borderInput,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
  },
  genderChipActive: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primarySoft,
  },
  genderText: { fontSize: 12.5, fontWeight: '600', color: COLORS.muted },
  genderTextActive: { color: COLORS.primary, fontWeight: '700' },
  forgotLink: { alignSelf: 'flex-end', marginTop: -4, marginBottom: 12 },
  forgotText: { fontSize: 12.5, fontWeight: '600', color: COLORS.primary },
  demoSection: {
    marginTop: 18,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderLight,
  },
  demoLabel: {
    fontSize: 11.5,
    fontWeight: '600',
    color: COLORS.muted,
    textAlign: 'center',
    marginBottom: 10,
  },
  demoGrid: { flexDirection: 'row', gap: 8 },
  demoBtn: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 6,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surfaceAlt,
    gap: 3,
  },
  demoTitle: { fontSize: 12, fontWeight: '700', color: COLORS.ink },
  demoSub: { fontSize: 10, color: COLORS.muted },
  legalNote: {
    textAlign: 'center',
    fontSize: 11.5,
    color: COLORS.muted,
    marginTop: 18,
  },
});
