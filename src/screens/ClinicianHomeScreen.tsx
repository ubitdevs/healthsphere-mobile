import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../contexts/AuthContext';
import { appointmentsApi, cliniciansApi } from '../api/endpoints';
import { COLORS } from '../theme/theme';
import {
  ActionButton,
  AvatarCircle,
  EmptyView,
  MobileHeader,
  ScreenContainer,
  SectionTitle,
  StatusPill,
  SurfaceCard,
} from '../components/UI';

export default function ClinicianHomeScreen() {
  const { user } = useAuth();
  const clinId = user?.clinician?.id;
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [kpis, setKpis] = useState<any>(null);
  const [earnings, setEarnings] = useState<any>(null);
  const [appointments, setAppointments] = useState<any[]>([]);
  const [patients, setPatients] = useState<any[]>([]);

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
      Alert.alert('Updated', `Appointment marked as ${status}.`);
      load();
    } catch {
      Alert.alert('Error', 'Could not update appointment.');
    }
  };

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
          <MobileHeader
            eyebrow={user?.clinician?.specialty || 'Practice Portal'}
            title={user?.clinician?.fullName || 'Doctor'}
            subtitle={user?.clinician?.facilityName || 'Partner Hospital'}
            right={<AvatarCircle name={user?.clinician?.fullName || 'Dr'} size={46} tone="sky" />}
          />

          {loading ? (
            <ActivityIndicator size="large" color={COLORS.primary} style={{ marginTop: 32 }} />
          ) : (
            <>
              <View style={styles.grid}>
                <SurfaceCard style={styles.statCard}>
                  <Text style={styles.statLbl}>Patients</Text>
                  <Text style={styles.statVal}>{patients.length}</Text>
                </SurfaceCard>
                <SurfaceCard style={styles.statCard}>
                  <Text style={styles.statLbl}>Consultations</Text>
                  <Text style={styles.statVal}>{appointments.length}</Text>
                </SurfaceCard>
                <SurfaceCard style={styles.statCard}>
                  <Text style={styles.statLbl}>Net Payout (85%)</Text>
                  <Text style={[styles.statVal, { color: COLORS.primary }]}>
                    PKR {earnings?.netPayout ?? earnings?.totalPayout ?? kpis?.totalEarnings ?? 0}
                  </Text>
                </SurfaceCard>
                <SurfaceCard style={styles.statCard}>
                  <Text style={styles.statLbl}>Rating</Text>
                  <Text style={styles.statVal}>★ {user?.clinician?.rating?.toFixed?.(1) || '4.9'}</Text>
                </SurfaceCard>
              </View>

              <SectionTitle title={`Consultation Queue (${appointments.length})`} />
              {appointments.length === 0 ? (
                <SurfaceCard><EmptyView icon="calendar-outline" title="No scheduled visits" /></SurfaceCard>
              ) : (
                appointments.slice(0, 10).map((apt) => (
                  <SurfaceCard key={apt.id}>
                    <View style={styles.rowBetween}>
                      <Text style={styles.title}>{apt.patient?.fullName || 'Patient'}</Text>
                      <StatusPill
                        label={apt.status}
                        tone={apt.status === 'confirmed' || apt.status === 'completed' ? 'emerald' : 'amber'}
                      />
                    </View>
                    <Text style={styles.meta}>
                      {apt.reason || 'Consultation'} · {new Date(apt.scheduledAt).toLocaleString()}
                    </Text>
                    <Text style={styles.meta}>
                      Fee: PKR {apt.consultationFee} · Your Payout: PKR {apt.clinicianPayoutAmount}
                    </Text>
                    {(apt.status === 'requested' || apt.status === 'confirmed') && (
                      <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
                        {apt.status === 'requested' && (
                          <ActionButton title="Confirm" size="sm" onPress={() => updateAptStatus(apt.id, 'confirmed')} style={{ flex: 1 }} />
                        )}
                        <ActionButton title="Complete" variant="tonal" size="sm" onPress={() => updateAptStatus(apt.id, 'completed')} style={{ flex: 1 }} />
                      </View>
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
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  statCard: { width: '48%', padding: 16, marginBottom: 12 },
  statLbl: { fontSize: 12, fontWeight: '600', color: COLORS.muted },
  statVal: { fontSize: 20, fontWeight: '800', color: COLORS.ink, marginTop: 6 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  title: { fontSize: 15.5, fontWeight: '700', color: COLORS.ink, flex: 1 },
  meta: { fontSize: 12.5, color: COLORS.muted, marginTop: 4 },
});
