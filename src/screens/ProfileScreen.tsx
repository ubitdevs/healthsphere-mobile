import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Linking,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../contexts/AuthContext';
import { appointmentsApi, notificationsApi, patientsApi } from '../api/endpoints';
import { COLORS } from '../theme/theme';
import { Badge, Card, EmptyState, PrimaryButton, ScreenContainer, SectionHeader } from '../components/UI';

export default function ProfileScreen() {
  const { user, logout } = useAuth();
  const patientId = user?.patient?.id;
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [appointments, setAppointments] = useState<any[]>([]);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [consents, setConsents] = useState<any[]>([]);

  const load = useCallback(async () => {
    try {
      const [aRes, nRes, cRes] = await Promise.all([
        appointmentsApi.list().catch(() => ({ data: [] })),
        notificationsApi.list().catch(() => ({ data: [] })),
        patientId ? patientsApi.consents(patientId).catch(() => ({ data: [] })) : Promise.resolve({ data: [] }),
      ]);
      setAppointments(Array.isArray(aRes.data) ? aRes.data : aRes.data?.data || []);
      setNotifications(Array.isArray(nRes.data) ? nRes.data : nRes.data?.data || []);
      setConsents(Array.isArray(cRes.data) ? cRes.data : cRes.data?.data || []);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [patientId]);

  useEffect(() => {
    load();
  }, [load]);

  const toggleConsent = async (facilityId: string, granted: boolean) => {
    if (!patientId) return;
    setConsents((prev) =>
      prev.map((c) => (c.facilityId === facilityId ? { ...c, granted } : c)),
    );
    try {
      await patientsApi.updateConsent(patientId, facilityId, granted);
    } catch {
      Alert.alert('Error', 'Could not update facility consent.');
      load();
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
          <Card>
            <View style={styles.rowBetween}>
              <View style={{ flex: 1 }}>
                <Text style={styles.name}>
                  {user?.patient?.fullName || user?.clinician?.fullName || 'HealthSphere Account'}
                </Text>
                <Text style={styles.email}>{user?.email}</Text>
              </View>
              <Badge label={(user?.role || 'user').toUpperCase()} tone="teal" />
            </View>
            <PrimaryButton title="Sign Out" variant="danger" onPress={logout} style={{ marginTop: 14 }} />
          </Card>

          {loading ? (
            <ActivityIndicator size="large" color={COLORS.primary} style={{ marginTop: 24 }} />
          ) : (
            <>
              <SectionHeader title={`Appointments (${appointments.length})`} />
              {appointments.length === 0 ? (
                <Card><EmptyState title="No appointments yet" /></Card>
              ) : (
                appointments.slice(0, 6).map((apt) => (
                  <Card key={apt.id}>
                    <View style={styles.rowBetween}>
                      <Text style={styles.itemTitle}>{apt.clinician?.fullName || apt.patient?.fullName || 'Consultation'}</Text>
                      <Badge
                        label={apt.status}
                        tone={apt.status === 'completed' || apt.status === 'confirmed' ? 'green' : apt.status === 'cancelled' ? 'red' : 'amber'}
                      />
                    </View>
                    <Text style={styles.meta}>
                      {new Date(apt.scheduledAt).toLocaleString()} • PKR {apt.consultationFee || 0} • Ref: {apt.bookingReference || '--'}
                    </Text>
                    <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
                      {apt.meetLink ? (
                        <TouchableOpacity
                          onPress={() => Linking.openURL(apt.meetLink)}
                          style={{ backgroundColor: COLORS.primarySoft, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 }}
                        >
                          <Text style={{ fontSize: 11.5, fontWeight: '700', color: COLORS.primary }}>Join Video Call</Text>
                        </TouchableOpacity>
                      ) : null}
                      {(apt.status === 'requested' || apt.status === 'confirmed') && (
                        <TouchableOpacity
                          onPress={async () => {
                            await appointmentsApi.update(apt.id, { status: 'cancelled' }).catch(() => {});
                            load();
                          }}
                          style={{ backgroundColor: COLORS.dangerBg, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 }}
                        >
                          <Text style={{ fontSize: 11.5, fontWeight: '700', color: COLORS.danger }}>Cancel</Text>
                        </TouchableOpacity>
                      )}
                    </View>
                  </Card>
                ))
              )}

              {patientId && consents.length > 0 && (
                <>
                  <SectionHeader title="Hospital Data-Sharing Consents" />
                  <Card>
                    {consents.slice(0, 8).map((c) => (
                      <View key={c.facilityId || c.id} style={styles.consentRow}>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.itemTitle}>{c.facility?.name || c.facilityName || 'Healthcare Facility'}</Text>
                          <Text style={styles.meta}>{c.facility?.city || 'Pakistan'}</Text>
                        </View>
                        <Switch
                          value={!!c.granted}
                          onValueChange={(val) => toggleConsent(c.facilityId || c.facility?.id, val)}
                          trackColor={{ false: COLORS.border, true: COLORS.primary }}
                        />
                      </View>
                    ))}
                  </Card>
                </>
              )}

              <SectionHeader
                title={`Notifications (${notifications.length})`}
                actionLabel="Mark All Read"
                onAction={async () => {
                  await notificationsApi.markAllRead().catch(() => {});
                  load();
                }}
              />
              {notifications.slice(0, 5).map((n) => (
                <Card key={n.id}>
                  <Text style={styles.itemTitle}>{n.title}</Text>
                  <Text style={styles.meta}>{n.body}</Text>
                </Card>
              ))}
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
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  name: { fontSize: 18, fontWeight: '900', color: COLORS.ink },
  email: { fontSize: 12.5, color: COLORS.muted, marginTop: 2 },
  itemTitle: { fontSize: 14, fontWeight: '800', color: COLORS.ink, flex: 1 },
  meta: { fontSize: 12, color: COLORS.muted, marginTop: 4 },
  consentRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: COLORS.border },
});
