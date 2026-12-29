import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useAuth } from '../contexts/AuthContext';
import { appointmentsApi, patientsApi } from '../api/endpoints';
import { COLORS, SHADOW } from '../theme/theme';
import { useResponsive } from '../theme/responsive';
import { Badge, Card, EmptyState, ScreenContainer, SectionHeader } from '../components/UI';

export default function PatientHomeScreen() {
  const { user } = useAuth();
  const navigation = useNavigation<any>();
  const { kpiColumns, fontScale } = useResponsive();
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
      const tlArr = Array.isArray(tlRes.data) ? tlRes.data : tlRes.data?.data || tlRes.data?.events || [];
      const labArr = Array.isArray(labRes.data) ? labRes.data : labRes.data?.data || [];
      const vitArr = Array.isArray(vitRes.data) ? vitRes.data : vitRes.data?.data || [];
      const insArr = Array.isArray(insRes.data) ? insRes.data : insRes.data?.data || [];
      const aptArr = Array.isArray(aptRes.data) ? aptRes.data : aptRes.data?.data || [];

      setTimelineCount(tlArr.length);
      setLabs(labArr);
      setVitals(vitArr);
      setInsights(insArr);
      setAppointments(aptArr);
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

  const kpis = [
    { label: 'Records', value: String(timelineCount), icon: 'document-text-outline' as const, color: COLORS.primary },
    { label: 'Lab Markers', value: String(labs.length), sub: `${abnormalLabs} flagged`, icon: 'flask-outline' as const, color: COLORS.info },
    { label: 'AI Insights', value: String(insights.length), icon: 'sparkles-outline' as const, color: COLORS.purple },
    { label: 'Bookings', value: String(appointments.length), icon: 'calendar-outline' as const, color: COLORS.warning },
  ];

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.scroll}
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
          {/* Hero Header */}
          <LinearGradient colors={[COLORS.primaryDark, COLORS.primary]} style={[styles.hero, SHADOW.elevated]}>
            <View style={styles.heroTop}>
              <View style={{ flex: 1 }}>
                <Text style={styles.heroEyebrow}>HEALTHSPHERE PATIENT PORTAL</Text>
                <Text style={[styles.heroName, { fontSize: fontScale(22) }]}>
                  {user?.patient?.fullName || 'Welcome Back'}
                </Text>
                <Text style={styles.heroMeta}>
                  {[user?.patient?.city, user?.patient?.bloodType ? `Blood ${user.patient.bloodType}` : null]
                    .filter(Boolean)
                    .join(' • ') || user?.email}
                </Text>
              </View>
              <View style={styles.heroIcon}>
                <Ionicons name="heart-circle" size={40} color={COLORS.primaryLight} />
              </View>
            </View>
            {user?.patient?.allergies && user.patient.allergies.length > 0 && (
              <View style={styles.allergyBanner}>
                <Ionicons name="warning-outline" size={14} color="#FDE68A" />
                <Text style={styles.allergyText} numberOfLines={1}>
                  Allergies: {user.patient.allergies.join(', ')}
                </Text>
              </View>
            )}
          </LinearGradient>

          {loading ? (
            <ActivityIndicator size="large" color={COLORS.primary} style={{ marginTop: 40 }} />
          ) : (
            <>
              {/* Adaptive KPI Grid */}
              <View style={styles.kpiGrid}>
                {kpis.map((k) => (
                  <View
                    key={k.label}
                    style={[
                      styles.kpiCard,
                      SHADOW.card,
                      { width: kpiColumns === 4 ? '23.5%' : '48.2%' },
                    ]}
                  >
                    <View style={[styles.kpiIconBox, { backgroundColor: `${k.color}15` }]}>
                      <Ionicons name={k.icon} size={18} color={k.color} />
                    </View>
                    <Text style={styles.kpiVal}>{k.value}</Text>
                    <Text style={styles.kpiLbl}>{k.label}</Text>
                    {k.sub ? <Text style={styles.kpiSub}>{k.sub}</Text> : null}
                  </View>
                ))}
              </View>

              {/* Quick Actions */}
              <SectionHeader title="Quick Actions" />
              <View style={styles.actionsRow}>
                {[
                  { label: 'Find Doctor', icon: 'search-outline' as const, tab: 'FindDoctor', bg: COLORS.primarySoft, fg: COLORS.primary },
                  { label: 'Log Vitals', icon: 'pulse-outline' as const, tab: 'Health', bg: COLORS.infoBg, fg: COLORS.info },
                  { label: 'AI Chat', icon: 'chatbubble-ellipses-outline' as const, tab: 'AIChat', bg: COLORS.purpleBg, fg: COLORS.purple },
                  { label: 'Consents', icon: 'shield-checkmark-outline' as const, tab: 'Profile', bg: COLORS.successBg, fg: COLORS.success },
                ].map((act) => (
                  <TouchableOpacity
                    key={act.label}
                    onPress={() => navigation.navigate(act.tab)}
                    style={[styles.actionTile, SHADOW.card]}
                  >
                    <View style={[styles.actionIcon, { backgroundColor: act.bg }]}>
                      <Ionicons name={act.icon} size={20} color={act.fg} />
                    </View>
                    <Text style={styles.actionLbl} numberOfLines={1}>{act.label}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              {/* Latest Vitals Snapshot */}
              {latestVital && (
                <>
                  <SectionHeader title="Latest Vitals Snapshot" actionLabel="View All" onAction={() => navigation.navigate('Health')} />
                  <Card>
                    <View style={styles.vitalRow}>
                      <View style={styles.vitalCol}>
                        <Text style={styles.vitalNum}>
                          {latestVital.systolic ?? '--'}/{latestVital.diastolic ?? '--'}
                        </Text>
                        <Text style={styles.vitalLbl}>BP (mmHg)</Text>
                      </View>
                      <View style={styles.vitalCol}>
                        <Text style={styles.vitalNum}>{latestVital.heartRate ?? '--'}</Text>
                        <Text style={styles.vitalLbl}>HR (bpm)</Text>
                      </View>
                      <View style={styles.vitalCol}>
                        <Text style={styles.vitalNum}>{latestVital.glucose ?? '--'}</Text>
                        <Text style={styles.vitalLbl}>Glucose</Text>
                      </View>
                      <View style={styles.vitalCol}>
                        <Text style={styles.vitalNum}>{latestVital.spo2 ?? '--'}%</Text>
                        <Text style={styles.vitalLbl}>SpO2</Text>
                      </View>
                    </View>
                  </Card>
                </>
              )}

              {/* Upcoming Appointment */}
              {upcomingApt && (
                <>
                  <SectionHeader title="Next Consultation" actionLabel="All" onAction={() => navigation.navigate('Profile')} />
                  <Card>
                    <View style={styles.aptTop}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.aptTitle}>{upcomingApt.clinician?.fullName || 'Specialist Consultation'}</Text>
                        <Text style={styles.aptSub}>
                          {upcomingApt.clinician?.specialty || upcomingApt.matchedSpecialty || 'Consultation'} • {upcomingApt.reason || 'Follow-up'}
                        </Text>
                      </View>
                      <Badge label={upcomingApt.status} tone={upcomingApt.status === 'confirmed' ? 'green' : 'amber'} />
                    </View>
                    <Text style={styles.aptMeta}>
                      {new Date(upcomingApt.scheduledAt).toLocaleString()} • {upcomingApt.isVirtual ? 'Virtual (Jitsi)' : 'In-Person'} • PKR {upcomingApt.consultationFee || 0}
                    </Text>
                  </Card>
                </>
              )}

              {/* AI Insights Feed */}
              <SectionHeader title="Latest AI Health Insights" />
              {insights.length === 0 ? (
                <Card><EmptyState title="No insights yet" subtitle="Log vitals or lab results to unlock AI insights." /></Card>
              ) : (
                insights.slice(0, 4).map((ins) => (
                  <Card key={ins.id}>
                    <View style={styles.insTop}>
                      <Badge
                        label={(ins.category || 'general').toUpperCase()}
                        tone={ins.severity === 'positive' ? 'green' : ins.severity === 'warning' ? 'amber' : 'teal'}
                      />
                      <Text style={styles.insConf}>
                        {ins.confidence ? `${Math.round(ins.confidence * 100)}% conf.` : 'AI'}
                      </Text>
                    </View>
                    <Text style={styles.insText}>{ins.insightText}</Text>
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
  scroll: { paddingVertical: 14, paddingBottom: 32 },
  hero: { borderRadius: 22, padding: 20, marginBottom: 16 },
  heroTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  heroEyebrow: { fontSize: 10, fontWeight: '800', color: COLORS.accent, letterSpacing: 1.1 },
  heroName: { fontWeight: '900', color: '#FFFFFF', marginTop: 4 },
  heroMeta: { fontSize: 12.5, color: COLORS.primaryLight, marginTop: 4 },
  heroIcon: { marginLeft: 12 },
  allergyBanner: {
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255,255,255,0.12)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
  },
  allergyText: { color: '#FEF3C7', fontSize: 11.5, fontWeight: '600', flex: 1 },
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 10 },
  kpiCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  kpiIconBox: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  kpiVal: { fontSize: 22, fontWeight: '900', color: COLORS.ink },
  kpiLbl: { fontSize: 12, fontWeight: '600', color: COLORS.inkSecondary, marginTop: 2 },
  kpiSub: { fontSize: 10.5, color: COLORS.danger, fontWeight: '700', marginTop: 2 },
  actionsRow: { flexDirection: 'row', gap: 10, marginBottom: 4 },
  actionTile: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    paddingVertical: 12,
    paddingHorizontal: 6,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  actionIcon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginBottom: 6 },
  actionLbl: { fontSize: 11.5, fontWeight: '700', color: COLORS.ink },
  vitalRow: { flexDirection: 'row', justifyContent: 'space-between' },
  vitalCol: { alignItems: 'center', flex: 1 },
  vitalNum: { fontSize: 16, fontWeight: '800', color: COLORS.primary },
  vitalLbl: { fontSize: 11, color: COLORS.muted, marginTop: 3 },
  aptTop: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 },
  aptTitle: { fontSize: 15, fontWeight: '800', color: COLORS.ink },
  aptSub: { fontSize: 12.5, color: COLORS.inkSecondary, marginTop: 2 },
  aptMeta: { fontSize: 11.5, color: COLORS.muted, marginTop: 8 },
  insTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  insConf: { fontSize: 11, color: COLORS.muted, fontWeight: '600' },
  insText: { fontSize: 13.5, color: COLORS.ink, lineHeight: 20 },
});
