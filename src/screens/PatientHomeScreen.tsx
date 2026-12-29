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
import { COLORS } from '../theme/theme';
import { useResponsive } from '../theme/responsive';
import {
  AvatarMedallion,
  Badge,
  Card,
  EmptyState,
  InlineAlert,
  PageHero,
  PrimaryButton,
  ProgressBar,
  ScreenContainer,
  SectionHeader,
  TopBar,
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
  const healthScore =
    labs.length > 0
      ? Math.max(68, Math.min(96, Math.round(94 - (abnormalLabs / Math.max(labs.length, 1)) * 22)))
      : 88;

  const kpis = [
    { label: 'Records', value: String(timelineCount), icon: 'document-text-outline' as const, bg: COLORS.primarySoft, fg: COLORS.primary },
    { label: 'Lab Markers', value: String(labs.length), sub: `${abnormalLabs} flagged`, icon: 'flask-outline' as const, bg: COLORS.infoBg, fg: COLORS.info },
    { label: 'AI Insights', value: String(insights.length), icon: 'sparkles-outline' as const, bg: COLORS.purpleBg, fg: COLORS.purple },
    { label: 'Appointments', value: String(appointments.length), icon: 'calendar-outline' as const, bg: COLORS.warningBg, fg: COLORS.warning },
  ];

  const metaLine = [
    user?.patient?.city,
    user?.patient?.bloodType ? `Blood ${user.patient.bloodType}` : null,
  ]
    .filter(Boolean)
    .join(' · ');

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
          <TopBar roleLabel="Patient" onBellPress={() => navigation.navigate('Profile')} />

          <PageHero
            title={`Welcome back, ${user?.patient?.fullName?.split(' ')[0] || 'Patient'}`}
            subtitle={metaLine || user?.email || 'Your unified clinical overview'}
            right={<AvatarMedallion name={user?.patient?.fullName || 'Patient'} size={44} tone="teal" />}
            footer={
              <View>
                <View style={styles.scoreRow}>
                  <Text style={styles.scoreLabel}>Longitudinal Health Readiness</Text>
                  <Text style={styles.scorePct}>{healthScore}%</Text>
                </View>
                <ProgressBar progress={healthScore / 100} color={COLORS.primary} height={6} />
              </View>
            }
          />

          {user?.patient?.allergies && user.patient.allergies.length > 0 && (
            <InlineAlert
              tone="amber"
              message={`Recorded Allergies: ${user.patient.allergies.join(', ')}`}
            />
          )}

          {loading ? (
            <ActivityIndicator size="large" color={COLORS.primary} style={{ marginTop: 32 }} />
          ) : (
            <>
              {/* Quick Actions */}
              <View style={styles.quickGrid}>
                {[
                  { label: 'Find Doctor', icon: 'search-outline' as const, tab: 'FindDoctor' },
                  { label: 'Log Vitals', icon: 'pulse-outline' as const, tab: 'Health' },
                  { label: 'AI Chat', icon: 'chatbubble-ellipses-outline' as const, tab: 'AIChat' },
                  { label: 'Consents', icon: 'shield-checkmark-outline' as const, tab: 'Profile' },
                ].map((a) => (
                  <TouchableOpacity
                    key={a.label}
                    onPress={() => navigation.navigate(a.tab)}
                    activeOpacity={0.75}
                    style={styles.quickBtn}
                  >
                    <View style={styles.quickIcon}>
                      <Ionicons name={a.icon} size={18} color={COLORS.primary} />
                    </View>
                    <Text style={styles.quickLbl} numberOfLines={1}>{a.label}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              {/* KPI Grid */}
              <SectionHeader title="Clinical Summary" />
              <View style={styles.kpiGrid}>
                {kpis.map((k) => (
                  <Card key={k.label} style={{ width: kpiColumns === 4 ? '23.5%' : '48.2%', padding: 14 }}>
                    <View style={styles.kpiHead}>
                      <View style={[styles.kpiIcon, { backgroundColor: k.bg }]}>
                        <Ionicons name={k.icon} size={16} color={k.fg} />
                      </View>
                      {k.sub ? <Text style={styles.kpiSub}>{k.sub}</Text> : null}
                    </View>
                    <Text style={styles.kpiVal}>{k.value}</Text>
                    <Text style={styles.kpiLbl}>{k.label}</Text>
                  </Card>
                ))}
              </View>

              {/* Latest Vitals */}
              <SectionHeader title="Latest Vitals" actionLabel="View Records" onAction={() => navigation.navigate('Health')} />
              {latestVital ? (
                <Card>
                  <View style={styles.vitalsGrid}>
                    <View style={styles.vitalItem}>
                      <Text style={styles.vitalLbl}>Blood Pressure</Text>
                      <Text style={styles.vitalVal}>
                        {latestVital.systolic ?? '--'}/{latestVital.diastolic ?? '--'}
                      </Text>
                      <Text style={styles.vitalUnit}>mmHg</Text>
                    </View>
                    <View style={styles.vitalDivider} />
                    <View style={styles.vitalItem}>
                      <Text style={styles.vitalLbl}>Heart Rate</Text>
                      <Text style={styles.vitalVal}>{latestVital.heartRate ?? '--'}</Text>
                      <Text style={styles.vitalUnit}>bpm</Text>
                    </View>
                    <View style={styles.vitalDivider} />
                    <View style={styles.vitalItem}>
                      <Text style={styles.vitalLbl}>SpO2</Text>
                      <Text style={styles.vitalVal}>{latestVital.spo2 ?? '--'}%</Text>
                      <Text style={styles.vitalUnit}>oxygen</Text>
                    </View>
                  </View>
                </Card>
              ) : (
                <Card>
                  <EmptyState title="No vitals logged yet" subtitle="Open Records to log your blood pressure, heart rate, or glucose." icon="pulse-outline" />
                </Card>
              )}

              {/* Upcoming Appointment */}
              <SectionHeader title="Upcoming Consultation" actionLabel="Book" onAction={() => navigation.navigate('FindDoctor')} />
              {upcomingApt ? (
                <Card>
                  <View style={styles.rowBetween}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
                      <AvatarMedallion name={upcomingApt.clinician?.fullName || 'Doctor'} size={40} tone="blue" />
                      <View style={{ flex: 1 }}>
                        <Text style={styles.itemTitle} numberOfLines={1}>
                          {upcomingApt.clinician?.fullName || 'Specialist Consultation'}
                        </Text>
                        <Text style={styles.itemMeta} numberOfLines={1}>
                          {upcomingApt.clinician?.specialty} · {upcomingApt.clinician?.facilityName}
                        </Text>
                      </View>
                    </View>
                    <Badge label={upcomingApt.status} tone={upcomingApt.status === 'confirmed' ? 'green' : 'amber'} />
                  </View>
                  <View style={styles.aptFooter}>
                    <Text style={styles.itemMeta}>
                      {new Date(upcomingApt.scheduledAt).toLocaleString()} · PKR {upcomingApt.consultationFee || 0}
                    </Text>
                    {upcomingApt.meetLink ? (
                      <PrimaryButton
                        title="Join Video Consultation"
                        icon="videocam-outline"
                        size="sm"
                        onPress={() => Linking.openURL(upcomingApt.meetLink)}
                        style={{ marginTop: 10 }}
                      />
                    ) : null}
                  </View>
                </Card>
              ) : (
                <Card>
                  <EmptyState
                    title="No upcoming consultations"
                    subtitle="Use Smart Doctor Matching to book a verified Pakistani specialist."
                    icon="calendar-outline"
                  />
                </Card>
              )}

              {/* AI Clinical Insights */}
              <SectionHeader title="AI Clinical Insights" actionLabel="Ask AI" onAction={() => navigation.navigate('AIChat')} />
              {insights.length === 0 ? (
                <Card>
                  <EmptyState title="No AI insights generated yet" subtitle="Add lab results to receive longitudinal biomarker summaries." icon="sparkles-outline" />
                </Card>
              ) : (
                insights.slice(0, 3).map((ins) => (
                  <Card key={ins.id}>
                    <View style={styles.rowBetween}>
                      <Badge
                        label={ins.category || 'Clinical Insight'}
                        tone={ins.severity === 'high' ? 'red' : ins.severity === 'moderate' ? 'amber' : 'teal'}
                      />
                      <Text style={styles.itemMeta}>{ins.trendDirection || 'stable'}</Text>
                    </View>
                    <Text style={styles.insightBody}>{ins.insightText}</Text>
                  </Card>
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
  scroll: { paddingBottom: 24 },
  scoreRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  scoreLabel: { fontSize: 12, fontWeight: '600', color: COLORS.inkSecondary },
  scorePct: { fontSize: 12.5, fontWeight: '700', color: COLORS.primary },
  quickGrid: { flexDirection: 'row', justifyContent: 'space-between', gap: 8, marginBottom: 12 },
  quickBtn: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 6,
    alignItems: 'center',
    gap: 6,
  },
  quickIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: COLORS.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickLbl: { fontSize: 11, fontWeight: '600', color: COLORS.ink },
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  kpiHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  kpiIcon: { width: 32, height: 32, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  kpiSub: { fontSize: 10.5, fontWeight: '600', color: COLORS.muted },
  kpiVal: { fontSize: 22, fontWeight: '800', color: COLORS.ink, letterSpacing: -0.4 },
  kpiLbl: { fontSize: 12, color: COLORS.muted, marginTop: 2 },
  vitalsGrid: { flexDirection: 'row', alignItems: 'center' },
  vitalItem: { flex: 1, alignItems: 'center' },
  vitalDivider: { width: 1, height: 36, backgroundColor: COLORS.border },
  vitalLbl: { fontSize: 11, color: COLORS.muted, fontWeight: '600' },
  vitalVal: { fontSize: 18, fontWeight: '800', color: COLORS.ink, marginTop: 3 },
  vitalUnit: { fontSize: 10.5, color: COLORS.muted },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  itemTitle: { fontSize: 14.5, fontWeight: '700', color: COLORS.ink },
  itemMeta: { fontSize: 12, color: COLORS.muted, marginTop: 2 },
  aptFooter: { marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: COLORS.borderLight },
  insightBody: { fontSize: 13, color: COLORS.inkSecondary, lineHeight: 19, marginTop: 8 },
});
