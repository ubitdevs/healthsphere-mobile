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
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../contexts/AuthContext';
import { appointmentsApi, notificationsApi, patientsApi } from '../api/endpoints';
import { COLORS } from '../theme/theme';
import {
  ActionButton,
  AvatarCircle,
  EmptyView,
  ScreenContainer,
  SectionTitle,
  StatusPill,
  SurfaceCard,
} from '../components/UI';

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
      prev.map((c) => ((c.facilityId || c.facility?.id) === facilityId ? { ...c, granted } : c)),
    );
    try {
      await patientsApi.updateConsent(patientId, facilityId, granted);
    } catch {
      Alert.alert('Error', 'Could not update consent.');
      load();
    }
  };

  const confirmSignOut = () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out of HealthSphere?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: () => logout() },
    ]);
  };

  const displayName = user?.patient?.fullName || user?.clinician?.fullName || 'HealthSphere Account';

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
          {/* Centered Native Mobile Profile Header */}
          <View style={styles.profileHead}>
            <AvatarCircle name={displayName} size={74} tone="teal" />
            <Text style={styles.name}>{displayName}</Text>
            <Text style={styles.email}>{user?.email}</Text>
            <View style={{ marginTop: 8 }}>
              <StatusPill label={(user?.role || 'user').toUpperCase()} tone="teal" />
            </View>
          </View>

          {loading ? (
            <ActivityIndicator size="large" color={COLORS.primary} style={{ marginTop: 24 }} />
          ) : (
            <>
              <SectionTitle title={`My Appointments (${appointments.length})`} />
              {appointments.length === 0 ? (
                <SurfaceCard><EmptyView icon="calendar-outline" title="No appointments yet" /></SurfaceCard>
              ) : (
                appointments.slice(0, 6).map((apt) => (
                  <SurfaceCard key={apt.id}>
                    <View style={styles.rowBetween}>
                      <Text style={styles.itemTitle} numberOfLines={1}>
                        {apt.clinician?.fullName || apt.patient?.fullName || 'Consultation'}
                      </Text>
                      <StatusPill
                        label={apt.status}
                        tone={
                          apt.status === 'completed' || apt.status === 'confirmed'
                            ? 'emerald'
                            : apt.status === 'cancelled'
                              ? 'rose'
                              : 'amber'
                        }
                      />
                    </View>
                    <Text style={styles.meta}>
                      {new Date(apt.scheduledAt).toLocaleString()} · PKR {apt.consultationFee || 0}
                    </Text>
                    <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
                      {apt.meetLink ? (
                        <ActionButton title="Join Video" icon="videocam" size="sm" onPress={() => Linking.openURL(apt.meetLink)} style={{ flex: 1 }} />
                      ) : null}
                      {(apt.status === 'requested' || apt.status === 'confirmed') && (
                        <ActionButton
                          title="Cancel"
                          variant="danger"
                          size="sm"
                          onPress={async () => {
                            await appointmentsApi.update(apt.id, { status: 'cancelled' }).catch(() => {});
                            load();
                          }}
                          style={{ flex: 1 }}
                        />
                      )}
                    </View>
                  </SurfaceCard>
                ))
              )}

              {patientId && consents.length > 0 && (
                <>
                  <SectionTitle title="Hospital Data Consents" />
                  <SurfaceCard>
                    {consents.slice(0, 8).map((c, idx) => (
                      <View
                        key={c.facilityId || c.id}
                        style={[styles.consentRow, idx === 0 && { paddingTop: 0, borderTopWidth: 0 }]}
                      >
                        <View style={{ flex: 1, paddingRight: 10 }}>
                          <Text style={styles.itemTitle}>{c.facility?.name || c.facilityName || 'Facility'}</Text>
                          <Text style={styles.meta}>{c.facility?.city || 'Pakistan'}</Text>
                        </View>
                        <Switch
                          value={!!c.granted}
                          onValueChange={(val) => toggleConsent(c.facilityId || c.facility?.id, val)}
                          trackColor={{ false: '#CBD5E1', true: COLORS.primary }}
                          thumbColor="#FFFFFF"
                        />
                      </View>
                    ))}
                  </SurfaceCard>
                </>
              )}

              <SectionTitle
                title={`Notifications (${notifications.length})`}
                action="Mark all read"
                onAction={async () => {
                  await notificationsApi.markAllRead().catch(() => {});
                  load();
                }}
              />
              {notifications.length === 0 ? (
                <SurfaceCard><EmptyView icon="notifications-outline" title="All caught up" /></SurfaceCard>
              ) : (
                notifications.slice(0, 5).map((n) => (
                  <SurfaceCard key={n.id}>
                    <View style={styles.rowBetween}>
                      <Text style={styles.itemTitle}>{n.title}</Text>
                      {!n.isRead && <StatusPill label="New" tone="teal" />}
                    </View>
                    <Text style={styles.meta}>{n.body || n.message}</Text>
                  </SurfaceCard>
                ))
              )}

              <View style={{ marginTop: 12 }}>
                <ActionButton title="Sign Out" icon="log-out-outline" variant="danger" onPress={confirmSignOut} />
              </View>
            </>
          )}
        </ScreenContainer>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  scroll: { paddingBottom: 32 },
  profileHead: { alignItems: 'center', paddingVertical: 22 },
  name: { fontSize: 22, fontWeight: '800', color: COLORS.ink, marginTop: 12, letterSpacing: -0.4 },
  email: { fontSize: 13.5, color: COLORS.muted, marginTop: 2 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  itemTitle: { fontSize: 15, fontWeight: '700', color: COLORS.ink, flex: 1 },
  meta: { fontSize: 12.5, color: COLORS.muted, marginTop: 3 },
  consentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.divider,
  },
});
