import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Linking,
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
import { COLORS, GRADIENTS, SHADOW } from '../theme/theme';
import { useResponsive } from '../theme/responsive';
import { AvatarMedallion, Badge, Card, EmptyState, ProgressBar, ScreenContainer, SectionHeader } from '../components/UI';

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
  const healthScore = labs.length > 0 ? Math.max(68, Math.min(96, Math.round(94 - (abnormalLabs / Math.max(labs.length, 1)) * 22))) : 88;

  const kpis = [
    { label: 'Records', value: String(timelineCount), icon: 'folder-open' as const, color: COLORS.primary },
    { label: 'Lab Markers', value: String(labs.length), sub: `${abnormalLabs} flagged`, icon: 'flask' as const, color: COLORS.info },
    { label: 'AI Insights', value: String(insights.length), icon: 'sparkles' as const, color: COLORS.purple },
    { label: 'Bookings', value: String(appointments.length), icon: 'calendar' as const, color: COLORS.warning },
  ];

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} tintColor={COLORS.primary} onRefresh={() => { setRefreshing(true); loadData(); }} />
        }
      >
        <ScreenContainer>
          {/* Top Brand Strip */}
          <View style={styles.topBrand}>
            <View style={styles.brandLeft}>
              <Image source={require('../../assets/icon.png')} style={styles.miniLogo} />
              <Text style={styles.brandWord}>
                Health<Text style={{ color: COLORS.primary }}>Sphere</Text>
              </Text>
            </View>
            <TouchableOpacity onPress={() => navigation.navigate('Profile')} style={styles.notifBtn}>
              <Ionicons name="notifications-outline" size={20} color={COLORS.ink} />
            </TouchableOpacity>
          </View>

          {/* Luminous Clinical Hero */}
          <LinearGradient colors={GRADIENTS.hero} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.hero, SHADOW.elevated]}>
            <View style={styles.heroRow}>
              <AvatarMedallion name={user?.patient?.fullName || 'Patient'} size={52} tone="teal" />
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={styles.heroGreet}>WELCOME BACK</Text>
                <Text style={[styles.heroName, { fontSize: fontScale(20) }]} numberOfLines={1}>
                  {user?.patient?.fullName || 'Patient'}
                </Text>
                <Text style={styles.heroSub}>
                  {[user?.patient?.city, user?.patient?.bloodType ? `Blood ${user.patient.bloodType}` : null].filter(Boolean).join(' • ') || user?.email}
                </Text>
              </View>
              <View style={styles.scorePill}>
                <Text style={styles.scoreVal}>{healthScore}</Text>
                <Text style={styles.scoreLbl}>SCORE</Text>
              </View>
            </View>

            <View style={{ marginTop: 14 }}>
              <View style={styles.heroBarRow}>
                <Text style={styles.heroBarLbl}>Longitudinal Health Readiness</Text>
                <Text style={styles.heroBarPct}>{healthScore}%</Text>
              </View>
              <ProgressBar progress={healthScore / 100} color={COLORS.accent} height={6} />
            </View>

            {user?.patient?.allergies && user.patient.allergies.length > 0 && (
              <View style={styles.allergyChip}>
                <Ionicons name="alert-circle" size={15} color="#FDE68A" />
                <Text style={styles.allergyTxt} numberOfLines={1}>
                  Allergies: {user.patient.allergies.join(', ')}
                </Text>
              </View>
            )}
          </LinearGradient>

          {loading ? (
            <ActivityIndicator size="large" color={COLORS.primary} style={{ marginTop: 40 }} />
          ) : (
            <>
              {/* Quick Actions Horizontal Ribbon */}
              <View style={styles.quickGrid}>
                {[
                  { label: 'Find Doctor', icon: 'search' as const, tab: 'FindDoctor', bg: COLORS.primarySoft, fg: COLORS.primary },
                  { label: 'Log Vitals', icon: 'pulse' as const, tab: 'Health', bg: COLORS.infoBg, fg: COLORS.info },
                  { label: 'AI Chat', icon: 'sparkles' as const, tab: 'AIChat', bg: COLORS.purpleBg, fg: COLORS.purple },
                  { label: 'Consents', icon: 'shield-checkmark' as const, tab: 'Profile', bg: COLORS.successBg, fg: COLORS.success },
                ].map((a) => (
                  <TouchableOpacity key={a.label} onPress={() => navigation.navigate(a.tab)} activeOpacity={0.82} style={[styles.quickTile, SHADOW.card]}>
                    <View style={[styles.quickIcon, { backgroundColor: a.bg }]}>
                      <Ionicons name={a.icon} size={20} color={a.fg} />
                    </View>
                    <Text style={styles.quickLbl} numberOfLines={1}>{a.label}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              {/* Adaptive KPI Grid */}
              <SectionHeader title="Clinical Overview" />
              <View style={styles.kpiGrid}>
                {kpis.map((k) => (
                  <View key={k.label} style={[styles.kpiCard, SHADOW.card, { width: kpiColumns === 4 ? '23.5%' : '48.2%' }]}>
                    <View style={styles.kpiHead}>
                      <View style={[styles.kpiIcon, { backgroundColor: `${k.color}16` }]}>
                        <Ionicons name={k.icon} size={17} color={k.color} />
                      </View>
                      {k.sub ? <Text style={styles.kpiFlag}>{k.sub}</Text> : null}
                    </View>
                    <Text style={styles.kpiVal}>{k.value}</Text>
                    <Text style={styles.kpiLbl}>{k.label}</Text>
                  </View>
                ))}
              </View>

              {/* Latest Vitals Strip */}
              {latestVital && (
                <>
                  <SectionHeader title="Latest Vitals" actionLabel="Log New" onAction={() => navigation.navigate('Health')} />
                  <Card style={styles.vitalCard}>
                    <View style={styles.vitalGrid}>
                      {[
                        ['BP', `${latestVital.systolic ?? '--'}/${latestVital.diastolic ?? '--'}`, 'mmHg', COLORS.primary],
                        ['Heart', `${latestVital.heartRate ?? '--'}`, 'bpm', COLORS.danger],
                        ['Glucose', `${latestVital.glucose ?? '--'}`, 'mg/dL', COLORS.warning],
                        ['SpO2', `${latestVital.spo2 ?? '--'}%`, 'O2', COLORS.info],
                      ].map(([lbl, val, unit, col]) => (
                        <View key={lbl} style={styles.vitalBox}>
                          <Text style={[styles.vitalNum, { color: col }]}>{val}</Text>
                          <Text style={styles.vitalUnit}>{unit}</Text>
                          <Text style={styles.vitalLbl}>{lbl}</Text>
                        </View>
                      ))}
                    </View>
                  </Card>
                </>
              )}

              {/* Next Consultation Card */}
              {upcomingApt && (
                <>
                  <SectionHeader title="Upcoming Consultation" actionLabel="All" onAction={() => navigation.navigate('Profile')} />
                  <Card>
                    <View style={styles.aptRow}>
                      <AvatarMedallion name={upcomingApt.clinician?.fullName || 'Doctor'} size={46} tone="blue" />
                      <View style={{ flex: 1, marginLeft: 12 }}>
                        <Text style={styles.aptName}>{upcomingApt.clinician?.fullName || 'Specialist'}</Text>
                        <Text style={styles.aptSub}>
                          {upcomingApt.clinician?.specialty || upcomingApt.matchedSpecialty} • PKR {upcomingApt.consultationFee || 0}
                        </Text>
                        <Text style={styles.aptTime}>{new Date(upcomingApt.scheduledAt).toLocaleString()}</Text>
                      </View>
                      <Badge label={upcomingApt.status} tone={upcomingApt.status === 'confirmed' ? 'green' : 'amber'} />
                    </View>
                    {upcomingApt.meetLink ? (
                      <TouchableOpacity onPress={() => Linking.openURL(upcomingApt.meetLink)} style={styles.meetBtn}>
                        <Ionicons name="videocam" size={16} color="#FFFFFF" />
                        <Text style={styles.meetTxt}>Join Jitsi Virtual Consultation</Text>
                      </TouchableOpacity>
                    ) : null}
                  </Card>
                </>
              )}

              {/* AI Health Insights */}
              <SectionHeader title="AI Health Intelligence" />
              {insights.length === 0 ? (
                <Card><EmptyState title="No AI insights yet" subtitle="Log vitals or lab markers to generate personalized insights." /></Card>
              ) : (
                insights.slice(0, 4).map((ins) => (
                  <Card key={ins.id}>
                    <View style={styles.insTop}>
                      <Badge
                        label={(ins.category || 'general').toUpperCase()}
                        tone={ins.severity === 'positive' ? 'green' : ins.severity === 'warning' ? 'amber' : 'teal'}
                      />
                      <Text style={styles.insConf}>{ins.confidence ? `${Math.round(ins.confidence * 100)}% confidence` : 'AI'}</Text>
                    </View>
                    <Text style={styles.insText}>{ins.insightText}</Text>
                    {ins.confidence ? (
                      <View style={{ marginTop: 10 }}>
                        <ProgressBar progress={ins.confidence} color={ins.severity === 'warning' ? COLORS.warning : COLORS.primary} height={4} />
                      </View>
                    ) : null}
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
  scroll: { paddingVertical: 10, paddingBottom: 24 },
  topBrand: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  brandLeft: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  miniLogo: { width: 32, height: 32, borderRadius: 10 },
  brandWord: { fontSize: 19, fontWeight: '900', color: COLORS.ink, letterSpacing: -0.4 },
  notifBtn: { width: 40, height: 40, borderRadius: 14, backgroundColor: COLORS.surface, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: COLORS.border },
  hero: { borderRadius: 26, padding: 20, marginBottom: 16 },
  heroRow: { flexDirection: 'row', alignItems: 'center' },
  heroGreet: { fontSize: 10, fontWeight: '800', color: COLORS.accent, letterSpacing: 1.2 },
  heroName: { fontWeight: '900', color: '#FFFFFF', marginTop: 2 },
  heroSub: { fontSize: 12, color: COLORS.primaryLight, marginTop: 2 },
  scorePill: { backgroundColor: 'rgba(255,255,255,0.12)', borderRadius: 16, paddingHorizontal: 12, paddingVertical: 8, alignItems: 'center', borderWidth: 1, borderColor: 'rgba(94,234,212,0.35)' },
  scoreVal: { fontSize: 20, fontWeight: '900', color: COLORS.accent },
  scoreLbl: { fontSize: 8.5, fontWeight: '800', color: '#FFFFFF', letterSpacing: 0.8 },
  heroBarRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  heroBarLbl: { fontSize: 11, color: COLORS.primaryLight, fontWeight: '600' },
  heroBarPct: { fontSize: 11, color: COLORS.accent, fontWeight: '800' },
  allergyChip: { marginTop: 12, flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(255,255,255,0.1)', paddingHorizontal: 11, paddingVertical: 7, borderRadius: 12 },
  allergyTxt: { color: '#FEF3C7', fontSize: 11.5, fontWeight: '700', flex: 1 },
  quickGrid: { flexDirection: 'row', gap: 10 },
  quickTile: { flex: 1, backgroundColor: COLORS.surface, borderRadius: 18, paddingVertical: 13, paddingHorizontal: 6, alignItems: 'center', borderWidth: 1, borderColor: COLORS.borderLight },
  quickIcon: { width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginBottom: 6 },
  quickLbl: { fontSize: 11.5, fontWeight: '800', color: COLORS.ink },
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 10 },
  kpiCard: { backgroundColor: COLORS.surface, borderRadius: 20, padding: 15, borderWidth: 1, borderColor: COLORS.borderLight },
  kpiHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 },
  kpiIcon: { width: 34, height: 34, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  kpiFlag: { fontSize: 10, fontWeight: '800', color: COLORS.danger },
  kpiVal: { fontSize: 24, fontWeight: '900', color: COLORS.ink },
  kpiLbl: { fontSize: 12, fontWeight: '600', color: COLORS.muted, marginTop: 2 },
  vitalCard: { paddingVertical: 14 },
  vitalGrid: { flexDirection: 'row', justifyContent: 'space-between' },
  vitalBox: { flex: 1, alignItems: 'center' },
  vitalNum: { fontSize: 16, fontWeight: '900' },
  vitalUnit: { fontSize: 9.5, color: COLORS.muted, fontWeight: '600' },
  vitalLbl: { fontSize: 11, color: COLORS.inkSecondary, fontWeight: '700', marginTop: 2 },
  aptRow: { flexDirection: 'row', alignItems: 'center' },
  aptName: { fontSize: 15, fontWeight: '800', color: COLORS.ink },
  aptSub: { fontSize: 12, color: COLORS.primary, fontWeight: '700', marginTop: 2 },
  aptTime: { fontSize: 11.5, color: COLORS.muted, marginTop: 2 },
  meetBtn: { marginTop: 12, backgroundColor: COLORS.primary, borderRadius: 12, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  meetTxt: { color: '#FFFFFF', fontSize: 12.5, fontWeight: '800' },
  insTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  insConf: { fontSize: 11, color: COLORS.muted, fontWeight: '700' },
  insText: { fontSize: 13.5, color: COLORS.ink, lineHeight: 20 },
});
