import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../contexts/AuthContext';
import { appointmentsApi, cliniciansApi } from '../api/endpoints';
import { COLORS, SHADOW } from '../theme/theme';
import { Badge, Card, EmptyState, ScreenContainer, SectionHeader } from '../components/UI';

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
        refreshControl={
          <RefreshControl refreshing={refreshing} tintColor={COLORS.primary} onRefresh={() => { setRefreshing(true); load(); }} />
        }
      >
        <ScreenContainer>
          <LinearGradient colors={[COLORS.primaryDark, COLORS.primary]} style={[styles.hero, SHADOW.elevated]}>
            <Text style={styles.eyebrow}>CLINICIAN PRACTICE PORTAL</Text>
            <Text style={styles.heroName}>{user?.clinician?.fullName || 'Consultant'}</Text>
            <Text style={styles.heroMeta}>
              {user?.clinician?.specialty} • {user?.clinician?.facilityName}
            </Text>
          </LinearGradient>

          {loading ? (
            <ActivityIndicator size="large" color={COLORS.primary} style={{ marginTop: 32 }} />
          ) : (
            <>
              <View style={styles.grid}>
                <Card style={styles.statCard}>
                  <Text style={styles.statVal}>{patients.length}</Text>
                  <Text style={styles.statLbl}>Patients</Text>
                </Card>
                <Card style={styles.statCard}>
                  <Text style={styles.statVal}>{appointments.length}</Text>
                  <Text style={styles.statLbl}>Bookings</Text>
                </Card>
                <Card style={styles.statCard}>
                  <Text style={styles.statVal}>PKR {earnings?.netPayout ?? earnings?.totalPayout ?? kpis?.totalEarnings ?? 0}</Text>
                  <Text style={styles.statLbl}>Net Payout (85%)</Text>
                </Card>
                <Card style={styles.statCard}>
                  <Text style={styles.statVal}>★ {user?.clinician?.rating?.toFixed?.(1) || '4.9'}</Text>
                  <Text style={styles.statLbl}>Rating</Text>
                </Card>
              </View>

              <SectionHeader title={`Consultation Queue (${appointments.length})`} />
              {appointments.length === 0 ? (
                <Card><EmptyState title="No scheduled consultations" /></Card>
              ) : (
                appointments.slice(0, 10).map((apt) => (
                  <Card key={apt.id}>
                    <View style={styles.rowBetween}>
                      <Text style={styles.itemTitle}>{apt.patient?.fullName || 'Patient'}</Text>
                      <Badge label={apt.status} tone={apt.status === 'confirmed' || apt.status === 'completed' ? 'green' : 'amber'} />
                    </View>
                    <Text style={styles.meta}>
                      {apt.reason || 'Consultation'} • {new Date(apt.scheduledAt).toLocaleString()}
                    </Text>
                    <Text style={styles.meta}>
                      Gross: PKR {apt.consultationFee} • Your Payout: PKR {apt.clinicianPayoutAmount}
                    </Text>
                    {apt.status === 'requested' && (
                      <View style={styles.btnRow}>
                        <TouchableOpacity onPress={() => updateAptStatus(apt.id, 'confirmed')} style={styles.confirmBtn}>
                          <Text style={styles.confirmTxt}>Confirm</Text>
                        </TouchableOpacity>
                        <TouchableOpacity onPress={() => updateAptStatus(apt.id, 'completed')} style={styles.completeBtn}>
                          <Text style={styles.confirmTxt}>Complete</Text>
                        </TouchableOpacity>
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
  scroll: { paddingVertical: 14, paddingBottom: 32 },
  hero: { borderRadius: 22, padding: 20, marginBottom: 14 },
  eyebrow: { fontSize: 10, fontWeight: '800', color: COLORS.accent, letterSpacing: 1 },
  heroName: { fontSize: 22, fontWeight: '900', color: '#FFFFFF', marginTop: 4 },
  heroMeta: { fontSize: 12.5, color: COLORS.primaryLight, marginTop: 4 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  statCard: { width: '48.2%' },
  statVal: { fontSize: 18, fontWeight: '900', color: COLORS.primary },
  statLbl: { fontSize: 12, color: COLORS.muted, marginTop: 3 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  itemTitle: { fontSize: 14.5, fontWeight: '800', color: COLORS.ink, flex: 1 },
  meta: { fontSize: 12, color: COLORS.muted, marginTop: 4 },
  btnRow: { flexDirection: 'row', gap: 8, marginTop: 10 },
  confirmBtn: { backgroundColor: COLORS.primary, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10 },
  completeBtn: { backgroundColor: COLORS.success, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10 },
  confirmTxt: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
});
