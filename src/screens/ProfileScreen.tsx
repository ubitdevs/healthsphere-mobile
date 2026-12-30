import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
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
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../contexts/AuthContext';
import { appointmentsApi, notificationsApi, patientsApi } from '../api/endpoints';
import { COLORS, SHADOW } from '../theme/theme';
import {
  ActionButton,
  AvatarCircle,
  BannerAlert,
  ConfirmModal,
  EmptyView,
  GradientHero,
  ScreenContainer,
  SectionGroup,
  SectionListRow,
  StatusPill,
} from '../components/UI';
import { formatDateTime, formatEnum, formatPKR, safeMeetUrl, statusTone, stripEmojis } from '../utils/format';

type ProfileTab = 'appointments' | 'consents' | 'alerts';

export default function ProfileScreen() {
  const { user, logout } = useAuth();
  const patientId = user?.patient?.id;
  const [tab, setTab] = useState<ProfileTab>('appointments');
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
    if (user?.role === 'clinician') return apt.patient?.fullName || 'Patient Consultation';
    if (user?.role === 'admin') {
      return `${apt.patient?.fullName || 'Patient'} → ${apt.clinician?.fullName || 'Clinician'}`;
    }
    return apt.clinician?.fullName || 'Specialist Consultation';
  };

  const tabs: { key: ProfileTab; label: string }[] = patientId
    ? [
        { key: 'appointments', label: `Visits (${appointments.length})` },
        { key: 'consents', label: `Consents (${consents.length})` },
        { key: 'alerts', label: `Alerts (${notifications.length})` },
      ]
    : [
        { key: 'appointments', label: `Visits (${appointments.length})` },
        { key: 'alerts', label: `Alerts (${notifications.length})` },
      ];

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
          {/* Compact Profile Hero */}
          <GradientHero style={{ marginTop: 12, marginBottom: 14 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
              <AvatarCircle name={displayName} size={56} tone="white" />
              <View style={{ flex: 1 }}>
                <Text style={styles.name} numberOfLines={1}>{displayName}</Text>
                <Text style={styles.email} numberOfLines={1}>{user?.email}</Text>
                <View style={styles.rolePill}>
                  <Ionicons name="shield-checkmark" size={11} color="#5EEAD4" />
                  <Text style={styles.rolePillTxt}>{formatEnum(user?.role || 'user')} Portal</Text>
                </View>
              </View>
            </View>
          </GradientHero>

          {/* Clean Single-Row Section Switcher */}
          <View style={styles.segment}>
            {tabs.map((t) => {
              const active = tab === t.key;
              return (
                <TouchableOpacity
                  key={t.key}
                  onPress={() => setTab(t.key)}
                  style={[styles.segBtn, active && [styles.segBtnActive, SHADOW.soft]]}
                >
                  <Text style={[styles.segTxt, active && styles.segTxtActive]} numberOfLines={1}>
                    {t.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {feedback ? <BannerAlert tone="rose" message={feedback} /> : null}

          {loading ? (
            <ActivityIndicator size="large" color={COLORS.primary} style={{ marginTop: 28 }} />
          ) : (
            <>
              {tab === 'appointments' && (
                <SectionGroup title={user?.role === 'admin' ? 'Platform Appointments' : 'My Appointments'}>
                  {appointments.length === 0 ? (
                    <EmptyView icon="calendar-outline" title="No appointments yet" />
                  ) : (
                    appointments.slice(0, 10).map((apt, idx) => {
                      const canJoinVideo = apt.status === 'confirmed' && !!apt.meetLink;
                      const canCancel = apt.status === 'requested' || apt.status === 'confirmed';
                      return (
                        <View key={apt.id} style={[styles.insetBlock, idx > 0 && styles.insetBorder]}>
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
                                  onPress={() => Linking.openURL(safeMeetUrl(apt.meetLink))}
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
                        </View>
                      );
                    })
                  )}
                </SectionGroup>
              )}

              {tab === 'consents' && patientId && (
                <SectionGroup title="Hospital Data Consents">
                  {consents.length === 0 ? (
                    <EmptyView icon="shield-checkmark-outline" title="No partner hospitals configured" />
                  ) : (
                    consents.slice(0, 10).map((c, idx) => (
                      <View key={c.facilityId || c.id} style={[styles.consentRow, idx === 0 && { borderTopWidth: 0 }]}>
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
                    ))
                  )}
                </SectionGroup>
              )}

              {tab === 'alerts' && (
                <SectionGroup
                  title="Notifications"
                  action={notifications.length > 0 ? 'Mark all read' : undefined}
                  onAction={
                    notifications.length > 0
                      ? async () => {
                          await notificationsApi.markAllRead().catch(() => {});
                          load();
                        }
                      : undefined
                  }
                >
                  {notifications.length === 0 ? (
                    <EmptyView icon="notifications-outline" title="All caught up" subtitle="No new alerts right now." />
                  ) : (
                    notifications.slice(0, 10).map((n, idx) => (
                      <View key={n.id} style={[styles.insetBlock, idx > 0 && styles.insetBorder]}>
                        <View style={styles.rowBetween}>
                          <Text style={styles.itemTitle} numberOfLines={1}>{stripEmojis(n.title)}</Text>
                          {!n.isRead && <StatusPill label="New" tone="teal" />}
                        </View>
                        <Text style={[styles.meta, { marginTop: 4 }]}>
                          {stripEmojis(String(n.body || n.message || '').replace(/Settings/gi, 'Consents'))}
                        </Text>
                      </View>
                    ))
                  )}
                </SectionGroup>
              )}

              <SectionGroup title="Account">
                <SectionListRow
                  isFirst
                  icon="log-out-outline"
                  iconBg={COLORS.roseBg}
                  iconColor={COLORS.rose}
                  title="Sign Out"
                  subtitle="Return to the HealthSphere sign-in screen"
                  onPress={() => setSignOutOpen(true)}
                />
              </SectionGroup>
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
  name: { fontSize: 19, fontWeight: '800', color: '#FFFFFF', letterSpacing: -0.3 },
  email: { fontSize: 12.5, color: 'rgba(255,255,255,0.8)', marginTop: 2 },
  rolePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.26)',
    paddingHorizontal: 9,
    paddingVertical: 3.5,
    borderRadius: 999,
    marginTop: 7,
    alignSelf: 'flex-start',
  },
  rolePillTxt: { fontSize: 11, fontWeight: '700', color: '#FFFFFF' },
  segment: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 4,
    marginBottom: 4,
  },
  segBtn: { flex: 1, paddingVertical: 9, borderRadius: 10, alignItems: 'center' },
  segBtnActive: { backgroundColor: COLORS.primarySoft },
  segTxt: { fontSize: 12.5, fontWeight: '700', color: COLORS.muted },
  segTxtActive: { color: COLORS.primary },
  insetBlock: { padding: 14 },
  insetBorder: { borderTopWidth: 1, borderTopColor: COLORS.divider },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  itemTitle: { fontSize: 14.5, fontWeight: '800', color: COLORS.ink, flex: 1 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 6 },
  meta: { fontSize: 12, color: COLORS.muted, flex: 1 },
  feeTxt: { fontSize: 13, fontWeight: '800', color: COLORS.primary },
  consentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 15,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.divider,
  },
});
