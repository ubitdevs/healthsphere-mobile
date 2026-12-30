import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useAuth } from '../contexts/AuthContext';
import { appointmentsApi, patientsApi } from '../api/endpoints';
import { COLORS, SHADOW } from '../theme/theme';
import {
  ActionButton,
  AvatarCircle,
  BannerAlert,
  EmptyView,
  GradientHero,
  ProgressBar,
  ScreenContainer,
  SectionGroup,
  SectionListRow,
  StatusPill,
} from '../components/UI';
import { formatDateTime, formatEnum, formatNumber, formatPKR, safeMeetUrl, statusTone } from '../utils/format';

export default function PatientHomeScreen() {
  const { user } = useAuth();
  const navigation = useNavigation<any>();
  const patientId = user?.patient?.id;

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [labs, setLabs] = useState<any[]>([]);
  const [vitals, setVitals] = useState<any[]>([]);
  const [insights, setInsights] = useState<any[]>([]);
  const [appointments, setAppointments] = useState<any[]>([]);

  const loadData = useCallback(async () => {
    if (!patientId) return;
    try {
      const [labRes, vitRes, insRes, aptRes] = await Promise.all([
        patientsApi.labs(patientId).catch(() => ({ data: [] })),
        patientsApi.vitals(patientId).catch(() => ({ data: [] })),
        patientsApi.insights(patientId).catch(() => ({ data: [] })),
        appointmentsApi.list().catch(() => ({ data: [] })),
      ]);
      setLabs(Array.isArray(labRes.data) ? labRes.data : labRes.data?.data || []);
      setVitals(Array.isArray(vitRes.data) ? vitRes.data : vitRes.data?.data || []);
      setInsights(Array.isArray(insRes.data) ? insRes.data : insRes.data?.data || []);
      setAppointments(Array.isArray(aptRes.data) ? aptRes.data : aptRes.data?.data || []);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [patientId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const abnormalLabs = labs.filter((l) => l.isAbnormal).length;
  const latestVital = vitals[0];
  const upcomingApt = appointments.find((a) => a.status === 'confirmed' || a.status === 'requested');
  const firstName = user?.patient?.fullName?.split(' ')[0] || 'There';
  const healthScore =
    labs.length > 0
      ? Math.max(68, Math.min(96, Math.round(94 - (abnormalLabs / Math.max(labs.length, 1)) * 22)))
      : 88;

  const quickActions = [
    { label: 'Doctors', icon: 'search' as const, tab: 'FindDoctor', bg: COLORS.primarySoft, fg: COLORS.primary },
    { label: 'Records', icon: 'heart' as const, tab: 'Health', bg: COLORS.roseBg, fg: COLORS.rose },
    { label: 'Ask AI', icon: 'sparkles' as const, tab: 'AIChat', bg: COLORS.indigoBg, fg: COLORS.indigo },
    { label: 'Profile', icon: 'shield-checkmark' as const, tab: 'Profile', bg: COLORS.skyBg, fg: COLORS.sky },
  ];

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            tintColor={COLORS.primary}
            onRefresh={() => {
              setRefreshing(true);
              loadData();
            }}
          />
        }
      >
        <ScreenContainer>
          {/* Minimal Top Bar */}
          <View style={styles.topHeader}>
            <TouchableOpacity onPress={() => navigation.navigate('Profile')} style={styles.greetRow} activeOpacity={0.8}>
              <AvatarCircle name={user?.patient?.fullName || 'Patient'} size={42} tone="teal" />
              <View style={{ marginLeft: 11, flex: 1 }}>
                <Text style={styles.greetSmall}>Welcome back</Text>
                <Text style={styles.greetName} numberOfLines={1}>{firstName}</Text>
              </View>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => navigation.navigate('Profile')}
              style={[styles.bellBtn, SHADOW.soft]}
              activeOpacity={0.75}
            >
              <Ionicons name="notifications-outline" size={20} color={COLORS.ink} />
              <View style={styles.bellDot} />
            </TouchableOpacity>
          </View>

          {loading ? (
            <ActivityIndicator size="large" color={COLORS.primary} style={{ marginTop: 48 }} />
          ) : (
            <>
              {/* Section 1: Unified Health Readiness & Vitals Hero */}
              <GradientHero style={{ marginBottom: 14 }}>
                <View style={styles.rowBetween}>
                  <View>
                    <Text style={styles.heroEyebrow}>HEALTH READINESS</Text>
                    <Text style={styles.heroScore}>
                      {healthScore}
                      <Text style={styles.heroDenom}> / 100</Text>
                    </Text>
                  </View>
                  <View style={styles.heroPill}>
                    <Ionicons name="water" size={12} color="#5EEAD4" />
                    <Text style={styles.heroPillTxt}>
                      {user?.patient?.bloodType ? `Blood ${user.patient.bloodType}` : user?.patient?.city || 'Active'}
                    </Text>
                  </View>
                </View>

                <View style={{ marginTop: 10 }}>
                  <ProgressBar
                    progress={healthScore / 100}
                    color="#5EEAD4"
                    trackColor="rgba(255,255,255,0.2)"
                    height={6}
                  />
                </View>

                {latestVital ? (
                  <View style={styles.heroVitals}>
                    <View style={styles.hvCell}>
                      <Text style={styles.hvLbl}>Blood Pressure</Text>
                      <Text style={styles.hvVal}>
                        {formatNumber(latestVital.systolic, 0)}/{formatNumber(latestVital.diastolic, 0)}
                      </Text>
                    </View>
                    <View style={styles.hvDiv} />
                    <View style={styles.hvCell}>
                      <Text style={styles.hvLbl}>Heart Rate</Text>
                      <Text style={styles.hvVal}>{formatNumber(latestVital.heartRate, 0)} bpm</Text>
                    </View>
                    <View style={styles.hvDiv} />
                    <View style={styles.hvCell}>
                      <Text style={styles.hvLbl}>SpO2</Text>
                      <Text style={styles.hvVal}>{formatNumber(latestVital.spo2, 1)}%</Text>
                    </View>
                  </View>
                ) : (
                  <Text style={styles.heroFoot}>
                    {abnormalLabs > 0
                      ? `${abnormalLabs} of ${labs.length} lab markers flagged for review`
                      : `${labs.length} lab markers tracked`}
                  </Text>
                )}
              </GradientHero>

              {/* Section 2: Quick Actions */}
              <View style={styles.quickGrid}>
                {quickActions.map((a) => (
                  <TouchableOpacity
                    key={a.label}
                    onPress={() => navigation.navigate(a.tab)}
                    activeOpacity={0.8}
                    style={[styles.quickTile, SHADOW.soft]}
                  >
                    <View style={[styles.quickIcon, { backgroundColor: a.bg }]}>
                      <Ionicons name={a.icon} size={18} color={a.fg} />
                    </View>
                    <Text style={styles.quickLbl} numberOfLines={1}>{a.label}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              {user?.patient?.allergies && user.patient.allergies.length > 0 && (
                <BannerAlert
                  tone="rose"
                  title="Allergies on File"
                  message={user.patient.allergies.join(', ')}
                />
              )}

              {/* Section 3: Next Consultation */}
              <SectionGroup
                title="Next Consultation"
                action="Find Doctor"
                onAction={() => navigation.navigate('FindDoctor')}
              >
                {upcomingApt ? (
                  <View style={{ padding: 15 }}>
                    <View style={styles.rowBetween}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 11, flex: 1 }}>
                        <AvatarCircle name={upcomingApt.clinician?.fullName || 'Doctor'} size={42} tone="sky" />
                        <View style={{ flex: 1 }}>
                          <Text style={styles.docTitle} numberOfLines={1}>{upcomingApt.clinician?.fullName || 'Specialist'}</Text>
                          <Text style={styles.docSub} numberOfLines={1}>
                            {upcomingApt.clinician?.specialty} · {upcomingApt.clinician?.facilityName}
                          </Text>
                        </View>
                      </View>
                      <StatusPill label={upcomingApt.status} tone={statusTone(upcomingApt.status)} />
                    </View>
                    <View style={styles.aptMetaRow}>
                      <Ionicons name="calendar-outline" size={14} color={COLORS.muted} />
                      <Text style={styles.aptTime}>{formatDateTime(upcomingApt.scheduledAt)}</Text>
                      <Text style={styles.aptFee}>{formatPKR(upcomingApt.consultationFee)}</Text>
                    </View>
                    {upcomingApt.status === 'confirmed' && upcomingApt.meetLink ? (
                      <ActionButton
                        title="Join Video Consultation"
                        icon="videocam"
                        size="md"
                        onPress={() => Linking.openURL(safeMeetUrl(upcomingApt.meetLink))}
                        style={{ marginTop: 12 }}
                      />
                    ) : null}
                  </View>
                ) : (
                  <EmptyView icon="calendar-outline" title="No upcoming visits" subtitle="Match with verified specialists in seconds." />
                )}
              </SectionGroup>

              {/* Section 4: Health Summary Shortcuts */}
              <SectionGroup
                title="Health Summary"
                action="Open Vault"
                onAction={() => navigation.navigate('Health')}
              >
                <SectionListRow
                  isFirst
                  icon="flask-outline"
                  iconBg={COLORS.skyBg}
                  iconColor={COLORS.sky}
                  title="Lab Results"
                  subtitle={abnormalLabs > 0 ? `${abnormalLabs} markers flagged for review` : 'All tracked markers normal'}
                  rightText={String(labs.length)}
                  onPress={() => navigation.navigate('Health')}
                />
                <SectionListRow
                  icon="heart-outline"
                  iconBg={COLORS.roseBg}
                  iconColor={COLORS.rose}
                  title="Vital Signs History"
                  subtitle={latestVital ? `Latest BP ${formatNumber(latestVital.systolic, 0)}/${formatNumber(latestVital.diastolic, 0)} mmHg` : 'Log your first reading'}
                  rightText={String(vitals.length)}
                  onPress={() => navigation.navigate('Health')}
                />
                <SectionListRow
                  icon="calendar-outline"
                  iconBg={COLORS.amberBg}
                  iconColor={COLORS.amber}
                  title="Appointments"
                  subtitle="View past & upcoming visits"
                  rightText={String(appointments.length)}
                  onPress={() => navigation.navigate('Profile')}
                />
              </SectionGroup>

              {/* Section 5: Clinical Insights (Grouped Inset List) */}
              <SectionGroup
                title="Clinical Insights"
                action="Ask AI"
                onAction={() => navigation.navigate('AIChat')}
              >
                {insights.length === 0 ? (
                  <EmptyView icon="sparkles-outline" title="No insights yet" subtitle="Add lab results to generate personalized trends." />
                ) : (
                  insights.slice(0, 3).map((ins, idx) => (
                    <View key={ins.id} style={[styles.insightRow, idx > 0 && styles.insightBorder]}>
                      <View style={styles.rowBetween}>
                        <StatusPill
                          label={ins.category || 'Insight'}
                          tone={ins.severity === 'high' ? 'rose' : ins.severity === 'moderate' ? 'amber' : 'teal'}
                        />
                        <Text style={styles.trendTxt}>{formatEnum(ins.trendDirection || 'stable')}</Text>
                      </View>
                      <Text style={styles.insightTxt}>{ins.insightText}</Text>
                    </View>
                  ))
                )}
              </SectionGroup>
            </>
          )}
        </ScreenContainer>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  scroll: { paddingBottom: 32 },
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
    paddingBottom: 14,
  },
  greetRow: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  greetSmall: { fontSize: 12, color: COLORS.muted, fontWeight: '600' },
  greetName: { fontSize: 21, fontWeight: '800', color: COLORS.ink, letterSpacing: -0.4 },
  bellBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bellDot: {
    position: 'absolute',
    top: 9,
    right: 10,
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: COLORS.rose,
  },
  heroEyebrow: { fontSize: 10.5, fontWeight: '800', color: 'rgba(255,255,255,0.75)', letterSpacing: 1 },
  heroScore: { fontSize: 30, fontWeight: '800', color: '#FFFFFF', letterSpacing: -0.8, marginTop: 2 },
  heroDenom: { fontSize: 14, fontWeight: '600', color: 'rgba(255,255,255,0.72)' },
  heroPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.24)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  heroPillTxt: { fontSize: 11.5, fontWeight: '700', color: '#FFFFFF' },
  heroVitals: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.13)',
    borderRadius: 14,
    paddingVertical: 10,
    paddingHorizontal: 8,
    marginTop: 14,
  },
  hvCell: { flex: 1, alignItems: 'center' },
  hvDiv: { width: 1, height: 28, backgroundColor: 'rgba(255,255,255,0.22)' },
  hvLbl: { fontSize: 10.5, color: 'rgba(255,255,255,0.76)', fontWeight: '600' },
  hvVal: { fontSize: 14.5, fontWeight: '800', color: '#FFFFFF', marginTop: 2, fontVariant: ['tabular-nums'] },
  heroFoot: { fontSize: 12, color: 'rgba(255,255,255,0.82)', marginTop: 10, fontWeight: '500' },
  quickGrid: { flexDirection: 'row', gap: 9, marginBottom: 12 },
  quickTile: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingVertical: 11,
    paddingHorizontal: 4,
    alignItems: 'center',
  },
  quickIcon: {
    width: 34,
    height: 34,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 5,
  },
  quickLbl: { fontSize: 11.5, fontWeight: '700', color: COLORS.ink },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  docTitle: { fontSize: 14.5, fontWeight: '800', color: COLORS.ink },
  docSub: { fontSize: 12, color: COLORS.muted, marginTop: 2 },
  aptMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.divider,
  },
  aptTime: { fontSize: 12, color: COLORS.inkSecondary, fontWeight: '600', flex: 1 },
  aptFee: { fontSize: 13, fontWeight: '800', color: COLORS.primary },
  insightRow: { padding: 14 },
  insightBorder: { borderTopWidth: 1, borderTopColor: COLORS.divider },
  trendTxt: { fontSize: 11.5, fontWeight: '700', color: COLORS.muted },
  insightTxt: { fontSize: 13, color: COLORS.inkSecondary, lineHeight: 19, marginTop: 8 },
});
