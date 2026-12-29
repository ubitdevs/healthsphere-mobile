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
  AvatarMedallion,
  Badge,
  Card,
  EmptyState,
  PageHero,
  PrimaryButton,
  ScreenContainer,
  SectionHeader,
  TopBar,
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
          <RefreshControl
            refreshing={refreshing}
            tintColor={COLORS.primary}
            onRefresh={() => {
              setRefreshing(true);
              load();
            }}
          />
        }
      >
        <ScreenContainer>
          <TopBar roleLabel="Clinician" />

          <PageHero
            title={user?.clinician?.fullName || 'Clinician Dashboard'}
            subtitle={`${user?.clinician?.specialty || 'Consultant'} · ${user?.clinician?.facilityName || 'Partner Hospital'}`}
            badge="Practice Portal"
            right={<AvatarMedallion name={user?.clinician?.fullName || 'Dr'} size={44} tone="blue" />}
          />

          {loading ? (
            <ActivityIndicator size="large" color={COLORS.primary} style={{ marginTop: 32 }} />
          ) : (
            <>
              <View style={styles.grid}>
                <Card style={styles.statCard}>
                  <Text style={styles.statLbl}>Consented Patients</Text>
                  <Text style={styles.statVal}>{patients.length}</Text>
                </Card>
                <Card style={styles.statCard}>
                  <Text style={styles.statLbl}>Consultations</Text>
                  <Text style={styles.statVal}>{appointments.length}</Text>
                </Card>
                <Card style={styles.statCard}>
                  <Text style={styles.statLbl}>Net Payout (85%)</Text>
                  <Text style={[styles.statVal, { color: COLORS.primary }]}>
                    PKR {earnings?.netPayout ?? earnings?.totalPayout ?? kpis?.totalEarnings ?? 0}
                  </Text>
                </Card>
                <Card style={styles.statCard}>
                  <Text style={styles.statLbl}>Verified Rating</Text>
                  <Text style={styles.statVal}>★ {user?.clinician?.rating?.toFixed?.(1) || '4.9'}</Text>
                </Card>
              </View>

              <SectionHeader title={`Consultation Queue (${appointments.length})`} />
              {appointments.length === 0 ? (
                <Card>
                  <EmptyState title="No scheduled consultations" icon="calendar-outline" />
                </Card>
              ) : (
                appointments.slice(0, 10).map((apt) => (
                  <Card key={apt.id}>
                    <View style={styles.rowBetween}>
                      <Text style={styles.itemTitle}>{apt.patient?.fullName || 'Patient'}</Text>
                      <Badge
                        label={apt.status}
                        tone={apt.status === 'confirmed' || apt.status === 'completed' ? 'green' : 'amber'}
                      />
                    </View>
                    <Text style={styles.meta}>
                      {apt.reason || 'Consultation'} · {new Date(apt.scheduledAt).toLocaleString()}
                    </Text>
                    <Text style={styles.meta}>
                      Gross: PKR {apt.consultationFee} · Your Payout (85%): PKR {apt.clinicianPayoutAmount}
                    </Text>
                    {(apt.status === 'requested' || apt.status === 'confirmed') && (
                      <View style={styles.btnRow}>
                        {apt.status === 'requested' && (
                          <PrimaryButton
                            title="Confirm"
                            size="sm"
                            onPress={() => updateAptStatus(apt.id, 'confirmed')}
                            style={{ flex: 1 }}
                          />
                        )}
                        <PrimaryButton
                          title="Mark Completed"
                          variant="secondary"
                          size="sm"
                          onPress={() => updateAptStatus(apt.id, 'completed')}
                          style={{ flex: 1 }}
                        />
                      </View>
                    )}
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
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  statCard: { width: '48.2%', padding: 14 },
  statLbl: { fontSize: 11.5, fontWeight: '600', color: COLORS.muted },
  statVal: { fontSize: 19, fontWeight: '800', color: COLORS.ink, marginTop: 4 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  itemTitle: { fontSize: 14.5, fontWeight: '700', color: COLORS.ink, flex: 1 },
  meta: { fontSize: 12, color: COLORS.muted, marginTop: 3 },
  btnRow: { flexDirection: 'row', gap: 8, marginTop: 10 },
});
