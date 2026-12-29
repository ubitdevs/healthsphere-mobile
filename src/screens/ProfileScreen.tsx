import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../contexts/AuthContext';
import { appointmentsApi, notificationsApi, patientsApi } from '../api/endpoints';
import { COLORS } from '../theme/theme';
import {
  ActionButton,
  AvatarCircle,
  BannerAlert,
  ConfirmModal,
  EmptyView,
  GradientHero,
  ScreenContainer,
  SectionTitle,
  StatusPill,
  SurfaceCard,
} from '../components/UI';
import { formatDateTime, formatEnum, formatPKR, statusTone, stripEmojis } from '../utils/format';

export default function ProfileScreen() {
  const { user, logout } = useAuth();
  const patientId = user?.patient?.id;
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [appointments, setAppointments] = useState<any[]>([]);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [consents, setConsents] = useState<any[]>([]);
  const [signOutOpen, setSignOutOpen] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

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
      setFeedback('Could not update hospital consent right now.');
      load();
    }
  };

  const displayName =
    user?.patient?.fullName ||
    user?.clinician?.fullName ||
    (user?.role === 'admin' ? 'Operations Administrator' : 'HealthSphere Account');

  const aptCounterparty = (apt: any) => {
    if (user?.role === 'clinician') {
      return apt.patient?.fullName || 'Patient Consultation';
    }
    if (user?.role === 'admin') {
      const p = apt.patient?.fullName || 'Patient';
      const d = apt.clinician?.fullName || 'Clinician';
      return `${p} → ${d}`;
    }
    return apt.clinician?.fullName || 'Specialist Consultation';
  };

  const shownNotifications = notifications.slice(0, 6);
  const shownAppointments = appointments.slice(0, 8);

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
          {/* Signature Profile Hero */}
          <GradientHero style={{ marginTop: 12, alignItems: 'center' }}>
            <AvatarCircle name={displayName} size={68} tone="white" />
            <Text style={styles.name}>{displayName}</Text>
            <Text style={styles.email}>{user?.email}</Text>
            <View style={styles.rolePill}>
              <Ionicons name="shield-checkmark" size={12} color="#5EEAD4" />
              <Text style={styles.rolePillTxt}>{formatEnum(user?.role || 'user')} Portal</Text>
            </View>
          </GradientHero>

          {feedback ? <BannerAlert tone="rose" message={feedback} /> : null}

          {loading ? (
            <ActivityIndicator size="large" color={COLORS.primary} style={{ marginTop: 24 }} />
          ) : (
            <>
              <SectionTitle
                title={
                  user?.role === 'admin'
                    ? `Recent Appointments (${appointments.length})`
                    : `My Appointments (${appointments.length})`
                }
              />
              {shownAppointments.length === 0 ? (
                <SurfaceCard><EmptyView icon="calendar-outline" title="No appointments yet" /></SurfaceCard>
              ) : (
                shownAppointments.map((apt) => {
                  const canJoinVideo = apt.status === 'confirmed' && !!apt.meetLink;
                  const canCancel = apt.status === 'requested' || apt.status === 'confirmed';
                  return (
                    <SurfaceCard key={apt.id} style={{ padding: 14 }}>
                      <View style={styles.rowBetween}>
                        <Text style={styles.itemTitle} numberOfLines={1}>{aptCounterparty(apt)}</Text>
                        <StatusPill label={apt.status} tone={statusTone(apt.status)} />
                      </View>
                      <View style={styles.metaRow}>
                        <Ionicons
                          name={apt.isVirtual === false ? 'business-outline' : 'videocam-outline'}
                          size={13}
                          color={COLORS.muted}
                        />
                        <Text style={styles.meta}>
                          {apt.isVirtual === false ? 'In-Person' : 'Video'} · {formatDateTime(apt.scheduledAt)}
                        </Text>
                        <Text style={styles.feeTxt}>{formatPKR(apt.consultationFee)}</Text>
                      </View>
                      {(canJoinVideo || canCancel) && (
                        <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
                          {canJoinVideo ? (
                            <ActionButton
                              title="Join Video"
                              icon="videocam"
                              size="sm"
                              onPress={() => Linking.openURL(apt.meetLink)}
                              style={{ flex: 1 }}
                            />
                          ) : null}
                          {canCancel ? (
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
                          ) : null}
                        </View>
                      )}
                    </SurfaceCard>
                  );
                })
              )}

              {patientId && consents.length > 0 && (
                <>
                  <SectionTitle title="Hospital Data Consents" />
                  <SurfaceCard style={{ paddingVertical: 6 }}>
                    {consents.slice(0, 8).map((c, idx) => (
                      <View
                        key={c.facilityId || c.id}
                        style={[styles.consentRow, idx === 0 && { borderTopWidth: 0 }]}
                      >
                        <View style={{ flex: 1, paddingRight: 10 }}>
                          <Text style={styles.itemTitle} numberOfLines={1}>
                            {c.facility?.name || c.facilityName || 'Partner Facility'}
                          </Text>
                          <Text style={styles.meta}>
                            {c.facility?.city || 'Karachi'}
                            {c.facility?.type ? ` · ${formatEnum(c.facility.type)}` : ''}
                          </Text>
                        </View>
                        <Switch
                          value={!!c.granted}
                          onValueChange={(val) => toggleConsent(c.facilityId || c.facility?.id, val)}
                          trackColor={{ false: COLORS.borderStrong, true: COLORS.primary }}
                          thumbColor="#FFFFFF"
                        />
                      </View>
                    ))}
                  </SurfaceCard>
                </>
              )}

              <SectionTitle
                title={`Notifications (${notifications.length})`}
                action={notifications.length > 0 ? 'Mark all read' : undefined}
                onAction={
                  notifications.length > 0
                    ? async () => {
                        await notificationsApi.markAllRead().catch(() => {});
                        load();
                      }
                    : undefined
                }
              />
              {shownNotifications.length === 0 ? (
                <SurfaceCard><EmptyView icon="notifications-outline" title="All caught up" subtitle="No new alerts right now." /></SurfaceCard>
              ) : (
                shownNotifications.map((n) => (
                  <SurfaceCard key={n.id} style={{ padding: 14 }}>
                    <View style={styles.rowBetween}>
                      <Text style={styles.itemTitle} numberOfLines={1}>{stripEmojis(n.title)}</Text>
                      {!n.isRead && <StatusPill label="New" tone="teal" />}
                    </View>
                    <Text style={styles.meta}>
                      {stripEmojis(String(n.body || n.message || '').replace(/Settings/gi, 'Hospital Data Consents'))}
                    </Text>
                  </SurfaceCard>
                ))
              )}

              <View style={{ marginTop: 10 }}>
                <ActionButton
                  title="Sign Out"
                  icon="log-out-outline"
                  variant="danger"
                  onPress={() => setSignOutOpen(true)}
                />
              </View>
            </>
          )}
        </ScreenContainer>
      </ScrollView>

      <ConfirmModal
        visible={signOutOpen}
        title="Sign Out of HealthSphere"
        message="You will be returned to the sign-in screen. Your clinical data remains safely synced."
        confirmLabel="Sign Out"
        destructive
        onCancel={() => setSignOutOpen(false)}
        onConfirm={() => {
          setSignOutOpen(false);
          logout();
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  scroll: { paddingBottom: 32 },
  name: { fontSize: 21, fontWeight: '800', color: '#FFFFFF', marginTop: 11, letterSpacing: -0.4 },
  email: { fontSize: 13, color: 'rgba(255,255,255,0.8)', marginTop: 2 },
  rolePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.26)',
    paddingHorizontal: 11,
    paddingVertical: 4.5,
    borderRadius: 999,
    marginTop: 10,
  },
  rolePillTxt: { fontSize: 11.5, fontWeight: '700', color: '#FFFFFF' },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  itemTitle: { fontSize: 14.5, fontWeight: '800', color: COLORS.ink, flex: 1 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 7 },
  meta: { fontSize: 12, color: COLORS.muted, flex: 1 },
  feeTxt: { fontSize: 13, fontWeight: '800', color: COLORS.primary },
  consentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 11,
    borderTopWidth: 1,
    borderTopColor: COLORS.divider,
  },
});
