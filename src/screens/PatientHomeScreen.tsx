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
  ProgressBar,
  ScreenContainer,
  SectionTitle,
  StatusPill,
  SurfaceCard,
} from '../components/UI';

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

  const bentoStats = [
    { label: 'Records', value: String(timelineCount), icon: 'document-text' as const, bg: COLORS.primarySoft, fg: COLORS.primary },
    { label: 'Lab Tests', value: String(labs.length), sub: abnormalLabs ? `${abnormalLabs} flagged` : 'All clear', icon: 'flask' as const, bg: COLORS.skyBg, fg: COLORS.sky },
    { label: 'AI Insights', value: String(insights.length), icon: 'sparkles' as const, bg: COLORS.indigoBg, fg: COLORS.indigo },
    { label: 'Visits', value: String(appointments.length), icon: 'calendar' as const, bg: COLORS.amberBg, fg: COLORS.amber },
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
          {/* Native Apple Health / One Medical Header */}
          <View style={styles.topHeader}>
            <TouchableOpacity onPress={() => navigation.navigate('Profile')} style={styles.greetRow} activeOpacity={0.8}>
              <AvatarCircle name={user?.patient?.fullName || 'Patient'} size={46} tone="teal" />
              <View style={{ marginLeft: 12, flex: 1 }}>
                <Text style={styles.greetSmall}>Welcome back</Text>
                <Text style={styles.greetName} numberOfLines={1}>{firstName}</Text>
              </View>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => navigation.navigate('Profile')}
              style={[styles.bellBtn, SHADOW.soft]}
              activeOpacity={0.75}
            >
              <Ionicons name="notifications-outline" size={21} color={COLORS.ink} />
              <View style={styles.bellDot} />
            </TouchableOpacity>
          </View>

          {/* Horizontal Quick Action Pills */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.actionsRow}>
            {[
              { label: 'Find Doctor', icon: 'search' as const, tab: 'FindDoctor', bg: COLORS.primary, fg: '#FFFFFF' },
              { label: 'Log Vitals', icon: 'heart' as const, tab: 'Health', bg: COLORS.surface, fg: COLORS.rose },
              { label: 'Ask AI', icon: 'sparkles' as const, tab: 'AIChat', bg: COLORS.surface, fg: COLORS.indigo },
              { label: 'Consents', icon: 'shield-checkmark' as const, tab: 'Profile', bg: COLORS.surface, fg: COLORS.primary },
            ].map((a) => (
              <TouchableOpacity
                key={a.label}
                onPress={() => navigation.navigate(a.tab)}
                activeOpacity={0.8}
                style={[styles.actionChip, SHADOW.soft, { backgroundColor: a.bg }]}
              >
                <Ionicons name={a.icon} size={16} color={a.fg} />
                <Text style={[styles.actionChipTxt, { color: a.bg === COLORS.primary ? '#FFFFFF' : COLORS.ink }]}>
                  {a.label}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          {user?.patient?.allergies && user.patient.allergies.length > 0 && (
            <BannerAlert tone="amber" message={`Allergies on file: ${user.patient.allergies.join(', ')}`} />
          )}

          {loading ? (
            <ActivityIndicator size="large" color={COLORS.primary} style={{ marginTop: 40 }} />
          ) : (
            <>
              {/* Readiness Summary Card */}
              <SurfaceCard>
                <View style={styles.rowBetween}>
                  <View>
                    <Text style={styles.cardEyebrow}>HEALTH READINESS</Text>
                    <Text style={styles.scoreBig}>{healthScore}<Text style={styles.scoreDenom}> / 100</Text></Text>
                  </View>
                  <StatusPill
                    label={user?.patient?.bloodType ? `Blood ${user.patient.bloodType}` : user?.patient?.city || 'Active'}
                    tone="teal"
                  />
                </View>
                <View style={{ marginTop: 12 }}>
                  <ProgressBar progress={healthScore / 100} color={COLORS.primary} height={8} />
                </View>
              </SurfaceCard>

              {/* 2x2 Bento Grid */}
              <View style={styles.bentoGrid}>
                {bentoStats.map((s) => (
                  <SurfaceCard
                    key={s.label}
                    style={{ width: kpiColumns === 4 ? '23.5%' : '48%', padding: 16, marginBottom: 12 }}
                  >
                    <View style={styles.rowBetween}>
                      <View style={[styles.bentoIcon, { backgroundColor: s.bg }]}>
                        <Ionicons name={s.icon} size={18} color={s.fg} />
                      </View>
                      {s.sub ? <Text style={styles.bentoSub}>{s.sub}</Text> : null}
                    </View>
                    <Text style={styles.bentoVal}>{s.value}</Text>
                    <Text style={styles.bentoLbl}>{s.label}</Text>
                  </SurfaceCard>
                ))}
              </View>

              {/* Latest Vitals Strip */}
              <SectionTitle title="Latest Vitals" action="Log new" onAction={() => navigation.navigate('Health')} />
              {latestVital ? (
                <SurfaceCard>
                  <View style={styles.vitalsRow}>
                    <View style={styles.vitalCell}>
                      <Ionicons name="heart" size={16} color={COLORS.rose} />
                      <Text style={styles.vitalVal}>{latestVital.systolic ?? '--'}/{latestVital.diastolic ?? '--'}</Text>
                      <Text style={styles.vitalLbl}>BP mmHg</Text>
                    </View>
                    <View style={styles.vitalDiv} />
                    <View style={styles.vitalCell}>
                      <Ionicons name="pulse" size={16} color={COLORS.primary} />
                      <Text style={styles.vitalVal}>{latestVital.heartRate ?? '--'}</Text>
                      <Text style={styles.vitalLbl}>Heart bpm</Text>
                    </View>
                    <View style={styles.vitalDiv} />
                    <View style={styles.vitalCell}>
                      <Ionicons name="water" size={16} color={COLORS.sky} />
                      <Text style={styles.vitalVal}>{latestVital.spo2 ?? '--'}%</Text>
                      <Text style={styles.vitalLbl}>SpO2</Text>
                    </View>
                  </View>
                </SurfaceCard>
              ) : (
                <SurfaceCard>
                  <EmptyView icon="heart-outline" title="No vitals recorded" subtitle="Tap Log new to record blood pressure, heart rate, or glucose." />
                </SurfaceCard>
              )}

              {/* Upcoming Appointment */}
              <SectionTitle title="Next Consultation" action="Find Doctor" onAction={() => navigation.navigate('FindDoctor')} />
              {upcomingApt ? (
                <SurfaceCard>
                  <View style={styles.rowBetween}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 }}>
                      <AvatarCircle name={upcomingApt.clinician?.fullName || 'Doctor'} size={44} tone="sky" />
                      <View style={{ flex: 1 }}>
                        <Text style={styles.docTitle} numberOfLines={1}>{upcomingApt.clinician?.fullName || 'Specialist'}</Text>
                        <Text style={styles.docSub} numberOfLines={1}>
                          {upcomingApt.clinician?.specialty} · {upcomingApt.clinician?.facilityName}
                        </Text>
                      </View>
                    </View>
                    <StatusPill label={upcomingApt.status} tone={upcomingApt.status === 'confirmed' ? 'emerald' : 'amber'} />
                  </View>
                  <Text style={styles.aptTime}>
                    {new Date(upcomingApt.scheduledAt).toLocaleString()} · PKR {upcomingApt.consultationFee || 0}
                  </Text>
                  {upcomingApt.meetLink ? (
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
                  <EmptyView icon="calendar-outline" title="No upcoming visits" subtitle="Match with verified Pakistani doctors in seconds." />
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
                      <Text style={styles.bentoSub}>{ins.trendDirection || 'stable'}</Text>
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
    paddingTop: 12,
    paddingBottom: 16,
  },
  greetRow: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  greetSmall: { fontSize: 12.5, color: COLORS.muted, fontWeight: '600' },
  greetName: { fontSize: 22, fontWeight: '800', color: COLORS.ink, letterSpacing: -0.4 },
  bellBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bellDot: {
    position: 'absolute',
    top: 11,
    right: 12,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.rose,
  },
  actionsRow: { gap: 10, paddingBottom: 16 },
  actionChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 15,
    paddingVertical: 11,
    borderRadius: 999,
  },
  actionChipTxt: { fontSize: 13, fontWeight: '700' },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  cardEyebrow: { fontSize: 11, fontWeight: '700', color: COLORS.muted, letterSpacing: 0.8 },
  scoreBig: { fontSize: 28, fontWeight: '800', color: COLORS.ink, letterSpacing: -0.6, marginTop: 2 },
  scoreDenom: { fontSize: 15, fontWeight: '600', color: COLORS.muted },
  bentoGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  bentoIcon: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  bentoSub: { fontSize: 11, fontWeight: '600', color: COLORS.muted },
  bentoVal: { fontSize: 24, fontWeight: '800', color: COLORS.ink, marginTop: 12, letterSpacing: -0.5 },
  bentoLbl: { fontSize: 12.5, color: COLORS.muted, marginTop: 2, fontWeight: '600' },
  vitalsRow: { flexDirection: 'row', alignItems: 'center' },
  vitalCell: { flex: 1, alignItems: 'center', gap: 3 },
  vitalDiv: { width: 1, height: 42, backgroundColor: COLORS.divider },
  vitalVal: { fontSize: 18, fontWeight: '800', color: COLORS.ink, marginTop: 2 },
  vitalLbl: { fontSize: 11, color: COLORS.muted, fontWeight: '600' },
  docTitle: { fontSize: 15.5, fontWeight: '700', color: COLORS.ink },
  docSub: { fontSize: 12.5, color: COLORS.muted, marginTop: 2 },
  aptTime: { fontSize: 12.5, color: COLORS.inkSecondary, marginTop: 12, fontWeight: '600' },
  insightTxt: { fontSize: 13.5, color: COLORS.inkSecondary, lineHeight: 20, marginTop: 10 },
});
