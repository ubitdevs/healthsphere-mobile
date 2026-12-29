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
import { useResponsive } from '../theme/responsive';
import {
  ActionButton,
  AvatarCircle,
  BannerAlert,
  EmptyView,
  GradientHero,
  ProgressBar,
  ScreenContainer,
  SectionTitle,
  StatusPill,
  SurfaceCard,
} from '../components/UI';
import { formatDateTime, formatEnum, formatNumber, formatPKR, statusTone } from '../utils/format';

export default function PatientHomeScreen() {
  const { user } = useAuth();
  const navigation = useNavigation<any>();
  const { kpiColumns } = useResponsive();
  const patientId = user?.patient?.id;

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [timelineCount, setTimelineCount] = useState(0);
  const [labs, setLabs] = useState<any[]>([]);
  const [vitals, setVitals] = useState<any[]>([]);
  const [insights, setInsights] = useState<any[]>([]);
  const [appointments, setAppointments] = useState<any[]>([]);

  const loadData = useCallback(async () => {
    if (!patientId) return;
    try {
      const [tlRes, labRes, vitRes, insRes, aptRes] = await Promise.all([
        patientsApi.timeline(patientId).catch(() => ({ data: [] })),
        patientsApi.labs(patientId).catch(() => ({ data: [] })),
        patientsApi.vitals(patientId).catch(() => ({ data: [] })),
        patientsApi.insights(patientId).catch(() => ({ data: [] })),
        appointmentsApi.list().catch(() => ({ data: [] })),
      ]);
      setTimelineCount((Array.isArray(tlRes.data) ? tlRes.data : tlRes.data?.data || tlRes.data?.events || []).length);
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
    { label: 'Vitals', icon: 'heart' as const, tab: 'Health', bg: COLORS.roseBg, fg: COLORS.rose },
    { label: 'Ask AI', icon: 'sparkles' as const, tab: 'AIChat', bg: COLORS.indigoBg, fg: COLORS.indigo },
    { label: 'Consents', icon: 'shield-checkmark' as const, tab: 'Profile', bg: COLORS.skyBg, fg: COLORS.sky },
  ];

  const bentoStats = [
    { label: 'Records', value: String(timelineCount), sub: 'Timeline', icon: 'document-text' as const, bg: COLORS.primarySoft, fg: COLORS.primary, tab: 'Health' },
    { label: 'Lab Tests', value: String(labs.length), sub: abnormalLabs ? `${abnormalLabs} to review` : 'All normal', icon: 'flask' as const, bg: COLORS.skyBg, fg: COLORS.sky, tab: 'Health' },
    { label: 'AI Insights', value: String(insights.length), sub: 'Active', icon: 'sparkles' as const, bg: COLORS.indigoBg, fg: COLORS.indigo, tab: 'AIChat' },
    { label: 'Visits', value: String(appointments.length), sub: 'Booked', icon: 'calendar' as const, bg: COLORS.amberBg, fg: COLORS.amber, tab: 'Profile' },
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
          {/* Clean Top Bar */}
          <View style={styles.topHeader}>
            <TouchableOpacity onPress={() => navigation.navigate('Profile')} style={styles.greetRow} activeOpacity={0.8}>
              <AvatarCircle name={user?.patient?.fullName || 'Patient'} size={44} tone="teal" />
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
              {/* Signature Deep Emerald-Teal Health Readiness Hero */}
              <GradientHero>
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
                <View style={{ marginTop: 12 }}>
                  <ProgressBar
                    progress={healthScore / 100}
                    color="#5EEAD4"
                    trackColor="rgba(255,255,255,0.2)"
                    height={7}
                  />
                </View>
                <Text style={styles.heroFoot}>
                  {abnormalLabs > 0
                    ? `${abnormalLabs} of ${labs.length} lab markers flagged for clinician follow-up`
                    : `${labs.length} lab markers tracked · All within expected range`}
                </Text>
              </GradientHero>

              {/* 4-Column Quick Action Grid (Zero Horizontal Clipping!) */}
              <View style={styles.quickGrid}>
                {quickActions.map((a) => (
                  <TouchableOpacity
                    key={a.label}
                    onPress={() => navigation.navigate(a.tab)}
                    activeOpacity={0.8}
                    style={[styles.quickTile, SHADOW.soft]}
                  >
                    <View style={[styles.quickIcon, { backgroundColor: a.bg }]}>
                      <Ionicons name={a.icon} size={19} color={a.fg} />
                    </View>
                    <Text style={styles.quickLbl} numberOfLines={1}>{a.label}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              {/* High-Contrast Clinical Allergy Alert */}
              {user?.patient?.allergies && user.patient.allergies.length > 0 && (
                <BannerAlert
                  tone="rose"
                  title="Clinical Allergy Alert"
                  message={`Recorded allergies: ${user.patient.allergies.join(', ')}`}
                />
              )}

              {/* Latest Vitals Strip (Cleanly Rounded Numbers!) */}
              <SectionTitle title="Latest Vitals" action="Log new" onAction={() => navigation.navigate('Health')} />
              {latestVital ? (
                <SurfaceCard>
                  <View style={styles.vitalsRow}>
                    <View style={styles.vitalCell}>
                      <View style={[styles.vitalDot, { backgroundColor: COLORS.roseBg }]}>
                        <Ionicons name="heart" size={14} color={COLORS.rose} />
                      </View>
                      <Text style={styles.vitalVal} numberOfLines={1}>
                        {formatNumber(latestVital.systolic, 0)}/{formatNumber(latestVital.diastolic, 0)}
                      </Text>
                      <Text style={styles.vitalLbl}>BP mmHg</Text>
                    </View>
                    <View style={styles.vitalDiv} />
                    <View style={styles.vitalCell}>
                      <View style={[styles.vitalDot, { backgroundColor: COLORS.primarySoft }]}>
                        <Ionicons name="pulse" size={14} color={COLORS.primary} />
                      </View>
                      <Text style={styles.vitalVal} numberOfLines={1}>
                        {formatNumber(latestVital.heartRate, 0)}
                      </Text>
                      <Text style={styles.vitalLbl}>Heart bpm</Text>
                    </View>
                    <View style={styles.vitalDiv} />
                    <View style={styles.vitalCell}>
                      <View style={[styles.vitalDot, { backgroundColor: COLORS.skyBg }]}>
                        <Ionicons name="water" size={14} color={COLORS.sky} />
                      </View>
                      <Text style={styles.vitalVal} numberOfLines={1}>
                        {formatNumber(latestVital.spo2, 1)}%
                      </Text>
                      <Text style={styles.vitalLbl}>SpO2</Text>
                    </View>
                  </View>
                </SurfaceCard>
              ) : (
                <SurfaceCard>
                  <EmptyView icon="heart-outline" title="No vitals recorded" subtitle="Tap Log new to track blood pressure, heart rate, or glucose." />
                </SurfaceCard>
              )}

              {/* 2x2 Bento Summary Grid */}
              <View style={styles.bentoGrid}>
                {bentoStats.map((s) => (
                  <TouchableOpacity
                    key={s.label}
                    activeOpacity={0.82}
                    onPress={() => navigation.navigate(s.tab)}
                    style={[styles.bentoCard, SHADOW.soft, { width: kpiColumns === 4 ? '23.5%' : '48.2%' }]}
                  >
                    <View style={styles.rowBetween}>
                      <View style={[styles.bentoIcon, { backgroundColor: s.bg }]}>
                        <Ionicons name={s.icon} size={17} color={s.fg} />
                      </View>
                      <Text style={styles.bentoSub} numberOfLines={1}>{s.sub}</Text>
                    </View>
                    <Text style={styles.bentoVal}>{s.value}</Text>
                    <Text style={styles.bentoLbl}>{s.label}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              {/* Next Consultation */}
              <SectionTitle title="Next Consultation" action="Find Doctor" onAction={() => navigation.navigate('FindDoctor')} />
              {upcomingApt ? (
                <SurfaceCard>
                  <View style={styles.rowBetween}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 11, flex: 1 }}>
                      <AvatarCircle name={upcomingApt.clinician?.fullName || 'Doctor'} size={44} tone="sky" />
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
                      onPress={() => Linking.openURL(upcomingApt.meetLink)}
                      style={{ marginTop: 12 }}
                    />
                  ) : null}
                </SurfaceCard>
              ) : (
                <SurfaceCard>
                  <EmptyView icon="calendar-outline" title="No upcoming visits" subtitle="Match with verified Pakistani specialists in seconds." />
                </SurfaceCard>
              )}

              {/* AI Insights */}
              <SectionTitle title="Clinical Insights" action="Ask AI" onAction={() => navigation.navigate('AIChat')} />
              {insights.length === 0 ? (
                <SurfaceCard>
                  <EmptyView icon="sparkles-outline" title="No insights yet" subtitle="Add lab results to generate personalized health trends." />
                </SurfaceCard>
              ) : (
                insights.slice(0, 3).map((ins) => (
                  <SurfaceCard key={ins.id}>
                    <View style={styles.rowBetween}>
                      <StatusPill
                        label={ins.category || 'Insight'}
                        tone={ins.severity === 'high' ? 'rose' : ins.severity === 'moderate' ? 'amber' : 'teal'}
                      />
                      <Text style={styles.trendTxt}>
                        Trend: {formatEnum(ins.trendDirection || 'stable')}
                      </Text>
                    </View>
                    <Text style={styles.insightTxt}>{ins.insightText}</Text>
                  </SurfaceCard>
                ))
              )}
            </>
          )}
        </ScreenContainer>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  scroll: { paddingBottom: 28 },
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
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bellDot: {
    position: 'absolute',
    top: 10,
    right: 11,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.rose,
  },
  heroEyebrow: { fontSize: 10.5, fontWeight: '800', color: 'rgba(255,255,255,0.75)', letterSpacing: 1 },
  heroScore: { fontSize: 32, fontWeight: '800', color: '#FFFFFF', letterSpacing: -0.8, marginTop: 2 },
  heroDenom: { fontSize: 15, fontWeight: '600', color: 'rgba(255,255,255,0.72)' },
  heroPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.25)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  heroPillTxt: { fontSize: 11.5, fontWeight: '700', color: '#FFFFFF' },
  heroFoot: { fontSize: 12, color: 'rgba(255,255,255,0.82)', marginTop: 10, fontWeight: '500' },
  quickGrid: { flexDirection: 'row', gap: 9, marginBottom: 14 },
  quickTile: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingVertical: 12,
    paddingHorizontal: 4,
    alignItems: 'center',
  },
  quickIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  quickLbl: { fontSize: 11.5, fontWeight: '700', color: COLORS.ink },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  vitalsRow: { flexDirection: 'row', alignItems: 'center' },
  vitalCell: { flex: 1, alignItems: 'center', gap: 4 },
  vitalDot: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  vitalDiv: { width: 1, height: 48, backgroundColor: COLORS.border },
  vitalVal: { fontSize: 17, fontWeight: '800', color: COLORS.ink, fontVariant: ['tabular-nums'] },
  vitalLbl: { fontSize: 11, color: COLORS.muted, fontWeight: '600' },
  bentoGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginTop: 2 },
  bentoCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    marginBottom: 11,
  },
  bentoIcon: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  bentoSub: { fontSize: 10.5, fontWeight: '700', color: COLORS.muted, maxWidth: '62%' },
  bentoVal: { fontSize: 23, fontWeight: '800', color: COLORS.ink, marginTop: 10, letterSpacing: -0.5 },
  bentoLbl: { fontSize: 12, color: COLORS.muted, marginTop: 1, fontWeight: '600' },
  docTitle: { fontSize: 15, fontWeight: '800', color: COLORS.ink },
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
  aptTime: { fontSize: 12.5, color: COLORS.inkSecondary, fontWeight: '600', flex: 1 },
  aptFee: { fontSize: 13.5, fontWeight: '800', color: COLORS.primary },
  trendTxt: { fontSize: 11.5, fontWeight: '700', color: COLORS.muted },
  insightTxt: { fontSize: 13.5, color: COLORS.inkSecondary, lineHeight: 20, marginTop: 9 },
});
