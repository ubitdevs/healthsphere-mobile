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
      Alert.alert('Error', 'Could not update facility consent.');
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
          <TopBar roleLabel={user?.role || 'Account'} />

          <PageHero
            title={displayName}
            subtitle={user?.email || 'Authenticated session'}
            badge={(user?.role || 'user').toUpperCase()}
            right={<AvatarMedallion name={displayName} size={46} tone="teal" />}
            footer={
              <PrimaryButton
                title="Sign Out"
                icon="log-out-outline"
                variant="danger"
                size="sm"
                onPress={confirmSignOut}
              />
            }
          />

          {loading ? (
            <ActivityIndicator size="large" color={COLORS.primary} style={{ marginTop: 24 }} />
          ) : (
            <>
              <SectionHeader title={`Appointments (${appointments.length})`} />
              {appointments.length === 0 ? (
                <Card>
                  <EmptyState title="No appointments yet" subtitle="Book a specialist from the Doctors tab." icon="calendar-outline" />
                </Card>
              ) : (
                appointments.slice(0, 6).map((apt) => (
                  <Card key={apt.id}>
                    <View style={styles.rowBetween}>
                      <Text style={styles.itemTitle} numberOfLines={1}>
                        {apt.clinician?.fullName || apt.patient?.fullName || 'Consultation'}
                      </Text>
                      <Badge
                        label={apt.status}
                        tone={
                          apt.status === 'completed' || apt.status === 'confirmed'
                            ? 'green'
                            : apt.status === 'cancelled'
                              ? 'red'
                              : 'amber'
                        }
                      />
                    </View>
                    <Text style={styles.meta}>
                      {new Date(apt.scheduledAt).toLocaleString()} · PKR {apt.consultationFee || 0} · Ref: {apt.bookingReference || '--'}
                    </Text>
                    <View style={styles.actionRow}>
                      {apt.meetLink ? (
                        <PrimaryButton
                          title="Join Video"
                          icon="videocam-outline"
                          size="sm"
                          onPress={() => Linking.openURL(apt.meetLink)}
                          style={{ flex: 1 }}
                        />
                      ) : null}
                      {(apt.status === 'requested' || apt.status === 'confirmed') && (
                        <PrimaryButton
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
                  </Card>
                ))
              )}

              {patientId && consents.length > 0 && (
                <>
                  <SectionHeader
                    title="Hospital Data-Sharing Consents"
                    subtitle="Control which Pakistani facilities can access your EHR"
                  />
                  <Card>
                    {consents.slice(0, 8).map((c, idx) => (
                      <View
                        key={c.facilityId || c.id}
                        style={[styles.consentRow, idx === 0 && { paddingTop: 0, borderTopWidth: 0 }]}
                      >
                        <View style={{ flex: 1, paddingRight: 10 }}>
                          <Text style={styles.itemTitle}>{c.facility?.name || c.facilityName || 'Healthcare Facility'}</Text>
                          <Text style={styles.meta}>{c.facility?.city || 'Pakistan'}</Text>
                        </View>
                        <Switch
                          value={!!c.granted}
                          onValueChange={(val) => toggleConsent(c.facilityId || c.facility?.id, val)}
                          trackColor={{ false: COLORS.borderInput, true: COLORS.primary }}
                          thumbColor="#FFFFFF"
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
              {notifications.length === 0 ? (
                <Card>
                  <EmptyState title="All caught up" subtitle="No new notifications." icon="notifications-outline" />
                </Card>
              ) : (
                notifications.slice(0, 6).map((n) => (
                  <Card key={n.id}>
                    <View style={styles.rowBetween}>
                      <Text style={styles.itemTitle}>{n.title}</Text>
                      {!n.isRead && <Badge label="New" tone="teal" />}
                    </View>
                    <Text style={styles.meta}>{n.body || n.message}</Text>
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
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  itemTitle: { fontSize: 14, fontWeight: '700', color: COLORS.ink, flex: 1 },
  meta: { fontSize: 12, color: COLORS.muted, marginTop: 3, lineHeight: 17 },
  actionRow: { flexDirection: 'row', gap: 8, marginTop: 10 },
  consentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderLight,
  },
});
