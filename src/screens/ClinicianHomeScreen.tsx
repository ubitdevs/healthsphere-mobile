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
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useAuth } from '../contexts/AuthContext';
import { appointmentsApi, cliniciansApi } from '../api/endpoints';
import { COLORS, SHADOW } from '../theme/theme';
import {
  ActionButton,
  AvatarCircle,
  BannerAlert,
  EmptyView,
  GradientHero,
  ScreenContainer,
  SectionTitle,
  StatusPill,
  SurfaceCard,
} from '../components/UI';
import { formatDateTime, formatPKR, statusTone } from '../utils/format';

export default function ClinicianHomeScreen() {
  const { user } = useAuth();
  const navigation = useNavigation<any>();
  const clinId = user?.clinician?.id;
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [kpis, setKpis] = useState<any>(null);
  const [earnings, setEarnings] = useState<any>(null);
  const [appointments, setAppointments] = useState<any[]>([]);
  const [patients, setPatients] = useState<any[]>([]);
  const [feedback, setFeedback] = useState<{ tone: 'emerald' | 'rose'; text: string } | null>(null);

  const load = useCallback(async () => {
    if (!clinId) return;
    try {
      const [k, e, a, p] = await Promise.all([
        cliniciansApi.kpis(clinId).catch(() => ({ data: null })),
        cliniciansApi.earnings(clinId).catch(() => ({ data: null })),
        appointmentsApi.list().catch(() => ({ data: [] })),
        cliniciansApi.patients(clinId).catch(() => ({ data: [] })),
      ]);
      setKpis(k.data);
      setEarnings(e.data);
      setAppointments(Array.isArray(a.data) ? a.data : a.data?.data || []);
      setPatients(Array.isArray(p.data) ? p.data : p.data?.data || []);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [clinId]);

  useEffect(() => {
    load();
  }, [load]);

  const updateAptStatus = async (id: string, status: string) => {
    try {
      await appointmentsApi.update(id, { status });
      setFeedback({ tone: 'emerald', text: `Appointment marked as ${status}.` });
      load();
    } catch {
      setFeedback({ tone: 'rose', text: 'Could not update appointment status.' });
    }
  };

  // Compute real payout from earnings API OR sum of completed/confirmed appointment payouts
  const sumFromApts = appointments
    .filter((a) => a.status === 'completed' || a.status === 'confirmed')
    .reduce((acc, a) => acc + Number(a.clinicianPayoutAmount || Math.round(Number(a.consultationFee || 0) * 0.85)), 0);

  const apiPayout = Number(
    earnings?.netPayout ??
      earnings?.totalPayout ??
      earnings?.netEarnings ??
      kpis?.totalEarnings ??
      kpis?.netPayout ??
      0,
  );
  const netPayout = apiPayout > 0 ? apiPayout : sumFromApts;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} tintColor={COLORS.primary} onRefresh={() => { setRefreshing(true); load(); }} />
        }
      >
        <ScreenContainer>
          {/* Signature Clinician Practice Hero */}
          <GradientHero style={{ marginTop: 12 }}>
            <View style={styles.rowBetween}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 }}>
                <AvatarCircle name={user?.clinician?.fullName || 'Doctor'} size={50} tone="white" />
                <View style={{ flex: 1 }}>
                  <Text style={styles.heroSpec}>{user?.clinician?.specialty || 'Practice Portal'}</Text>
                  <Text style={styles.heroName} numberOfLines={1}>{user?.clinician?.fullName || 'Doctor'}</Text>
                  <Text style={styles.heroHosp} numberOfLines={1}>{user?.clinician?.facilityName || 'Partner Hospital'}</Text>
                </View>
              </View>
            </View>
            <View style={styles.heroStatsRow}>
              <View style={styles.heroStatItem}>
                <Text style={styles.heroStatLbl}>Net Payout (85%)</Text>
                <Text style={styles.heroStatVal}>{formatPKR(netPayout)}</Text>
              </View>
              <View style={styles.heroStatDiv} />
              <View style={styles.heroStatItem}>
                <Text style={styles.heroStatLbl}>Consultation Fee</Text>
                <Text style={styles.heroStatVal}>{formatPKR(user?.clinician?.consultationFee || 3500)}</Text>
              </View>
            </View>
          </GradientHero>

          {feedback ? <BannerAlert tone={feedback.tone} message={feedback.text} /> : null}

          {loading ? (
            <ActivityIndicator size="large" color={COLORS.primary} style={{ marginTop: 32 }} />
          ) : (
            <>
              <View style={styles.grid}>
                <TouchableOpacity
                  activeOpacity={0.82}
                  onPress={() => navigation.navigate('Patients')}
                  style={[styles.statCard, SHADOW.soft]}
                >
                  <View style={[styles.statIcon, { backgroundColor: COLORS.primarySoft }]}>
                    <Ionicons name="people" size={17} color={COLORS.primary} />
                  </View>
                  <Text style={styles.statVal}>{patients.length}</Text>
                  <Text style={styles.statLbl}>Consented Patients</Text>
                </TouchableOpacity>
                <View style={[styles.statCard, SHADOW.soft]}>
                  <View style={[styles.statIcon, { backgroundColor: COLORS.skyBg }]}>
                    <Ionicons name="calendar" size={17} color={COLORS.sky} />
                  </View>
                  <Text style={styles.statVal}>{appointments.length}</Text>
                  <Text style={styles.statLbl}>Total Consultations</Text>
                </View>
                <View style={[styles.statCard, SHADOW.soft]}>
                  <View style={[styles.statIcon, { backgroundColor: COLORS.amberBg }]}>
                    <Ionicons name="star" size={17} color={COLORS.amber} />
                  </View>
                  <Text style={styles.statVal}>{user?.clinician?.rating?.toFixed?.(1) || '4.9'}</Text>
                  <Text style={styles.statLbl}>Patient Rating</Text>
                </View>
                <TouchableOpacity
                  activeOpacity={0.82}
                  onPress={() => navigation.navigate('AIAssist')}
                  style={[styles.statCard, SHADOW.soft]}
                >
                  <View style={[styles.statIcon, { backgroundColor: COLORS.indigoBg }]}>
                    <Ionicons name="sparkles" size={17} color={COLORS.indigo} />
                  </View>
                  <Text style={styles.statVal}>Ready</Text>
                  <Text style={styles.statLbl}>Clinical AI Copilot</Text>
                </TouchableOpacity>
              </View>

              <SectionTitle
                title={`Consultation Queue (${appointments.length})`}
                action="View Patients"
                onAction={() => navigation.navigate('Patients')}
              />
              {appointments.length === 0 ? (
                <SurfaceCard><EmptyView icon="calendar-outline" title="No scheduled consultations" /></SurfaceCard>
              ) : (
                appointments.slice(0, 10).map((apt) => (
                  <SurfaceCard key={apt.id} style={{ padding: 14 }}>
                    <View style={styles.rowBetween}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
                        <AvatarCircle name={apt.patient?.fullName || 'Patient'} size={40} tone="teal" />
                        <View style={{ flex: 1 }}>
                          <Text style={styles.title} numberOfLines={1}>{apt.patient?.fullName || 'Patient'}</Text>
                          <Text style={styles.meta} numberOfLines={1}>{apt.reason || 'Specialist Consultation'}</Text>
                        </View>
                      </View>
                      <StatusPill label={apt.status} tone={statusTone(apt.status)} />
                    </View>
                    <View style={styles.aptFooter}>
                      <Text style={styles.meta}>{formatDateTime(apt.scheduledAt)}</Text>
                      <Text style={styles.payoutTxt}>
                        Payout: {formatPKR(apt.clinicianPayoutAmount || Math.round(Number(apt.consultationFee || 0) * 0.85))}
                      </Text>
                    </View>
                    {(apt.status === 'requested' || apt.status === 'confirmed') ? (
                      <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
                        {apt.status === 'requested' && (
                          <ActionButton title="Confirm" size="sm" onPress={() => updateAptStatus(apt.id, 'confirmed')} style={{ flex: 1 }} />
                        )}
                        <ActionButton title="Mark Completed" variant="tonal" size="sm" onPress={() => updateAptStatus(apt.id, 'completed')} style={{ flex: 1 }} />
                      </View>
                    ) : (
                      <ActionButton
                        title="Open Patient Roster & Notes"
                        icon="document-text-outline"
                        variant="tonal"
                        size="sm"
                        onPress={() => navigation.navigate('Patients')}
                        style={{ marginTop: 10 }}
                      />
                    )}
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
  heroSpec: { fontSize: 11, fontWeight: '800', color: '#5EEAD4', textTransform: 'uppercase', letterSpacing: 0.8 },
  heroName: { fontSize: 20, fontWeight: '800', color: '#FFFFFF', letterSpacing: -0.3, marginTop: 1 },
  heroHosp: { fontSize: 12, color: 'rgba(255,255,255,0.8)', marginTop: 1 },
  heroStatsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.13)',
    borderRadius: 14,
    padding: 12,
    marginTop: 14,
  },
  heroStatItem: { flex: 1 },
  heroStatDiv: { width: 1, height: 30, backgroundColor: 'rgba(255,255,255,0.22)', marginHorizontal: 12 },
  heroStatLbl: { fontSize: 11, color: 'rgba(255,255,255,0.78)', fontWeight: '600' },
  heroStatVal: { fontSize: 16, fontWeight: '800', color: '#FFFFFF', marginTop: 2 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  statCard: {
    width: '48.2%',
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    marginBottom: 11,
  },
  statIcon: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  statLbl: { fontSize: 12, fontWeight: '600', color: COLORS.muted, marginTop: 2 },
  statVal: { fontSize: 20, fontWeight: '800', color: COLORS.ink, marginTop: 8 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  title: { fontSize: 15, fontWeight: '800', color: COLORS.ink },
  meta: { fontSize: 12, color: COLORS.muted, marginTop: 2 },
  aptFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 10,
    paddingTop: 9,
    borderTopWidth: 1,
    borderTopColor: COLORS.divider,
  },
  payoutTxt: { fontSize: 12.5, fontWeight: '800', color: COLORS.primary },
});
