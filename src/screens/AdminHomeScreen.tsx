import React, { useCallback, useEffect, useMemo, useState } from 'react';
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
import { adminApi } from '../api/endpoints';
import { COLORS, SHADOW } from '../theme/theme';
import {
  ActionButton,
  BannerAlert,
  EmptyView,
  GradientHero,
  ScreenContainer,
  SectionTitle,
  StatusPill,
  SurfaceCard,
} from '../components/UI';
import { formatDate, formatPKR, statusTone } from '../utils/format';

export default function AdminHomeScreen() {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [counts, setCounts] = useState({ users: 0, doctors: 0, facilities: 0 });
  const [settings, setSettings] = useState<any>(null);
  const [commissions, setCommissions] = useState<any[]>([]);
  const [statusFilter, setStatusFilter] = useState<'all' | 'earned' | 'settled' | 'voided'>('all');
  const [feedback, setFeedback] = useState<{ tone: 'emerald' | 'rose'; text: string } | null>(null);

  const load = useCallback(async () => {
    try {
      const [m, s, c, uRes, dRes, fRes] = await Promise.all([
        adminApi.metrics().catch(() => ({ data: null })),
        adminApi.settings().catch(() => ({ data: null })),
        adminApi.commissions().catch(() => ({ data: [] })),
        adminApi.resource('users').catch(() => ({ data: [] })),
        adminApi.resource('clinicians').catch(() => ({ data: [] })),
        adminApi.resource('facilities').catch(() => ({ data: [] })),
      ]);
      const toArr = (x: any) => (Array.isArray(x?.data) ? x.data : x?.data?.data || x?.data?.items || []);
      const mData = m.data || {};
      setCounts({
        users: Number(mData?.totals?.users ?? mData?.usersCount ?? mData?.users ?? toArr(uRes).length) || toArr(uRes).length,
        doctors: Number(mData?.totals?.clinicians ?? mData?.cliniciansCount ?? mData?.clinicians ?? toArr(dRes).length) || toArr(dRes).length,
        facilities: Number(mData?.totals?.facilities ?? mData?.facilitiesCount ?? mData?.facilities ?? toArr(fRes).length) || toArr(fRes).length,
      });
      setSettings(s.data);
      setCommissions(Array.isArray(c.data) ? c.data : c.data?.data || c.data?.ledgers || []);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const settle = async (id: string) => {
    try {
      await adminApi.settleCommission(id, 'Settled via HealthSphere Mobile');
      setFeedback({ tone: 'emerald', text: 'Commission payout marked as settled.' });
      load();
    } catch {
      setFeedback({ tone: 'rose', text: 'Unable to settle this ledger entry.' });
    }
  };

  const toggleRate = async () => {
    const nextRate = (settings?.commissionRatePct ?? 15) === 15 ? 12 : 15;
    try {
      await adminApi.updateSettings({ commissionRatePct: nextRate });
      setFeedback({ tone: 'emerald', text: `Platform commission updated to ${nextRate}%.` });
      load();
    } catch {
      setFeedback({ tone: 'rose', text: 'Could not update commission rate.' });
    }
  };

  const filteredLedgers = useMemo(() => {
    if (statusFilter === 'all') return commissions;
    return commissions.filter((l) => String(l.status || '').toLowerCase() === statusFilter);
  }, [commissions, statusFilter]);

  const rate = settings?.commissionRatePct ?? 15;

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
          {/* Signature Admin Governance Hero */}
          <GradientHero style={{ marginTop: 12 }}>
            <Text style={styles.heroEyebrow}>ADMIN GOVERNANCE</Text>
            <Text style={styles.heroTitle}>Network Operations</Text>
            <View style={styles.rateBox}>
              <View style={{ flex: 1 }}>
                <Text style={styles.rateLbl}>Active Platform Commission</Text>
                <Text style={styles.rateVal}>{rate}% Platform · {100 - rate}% Clinician</Text>
              </View>
              <ActionButton
                title={`Set ${rate === 15 ? '12%' : '15%'}`}
                variant="white"
                size="sm"
                onPress={toggleRate}
              />
            </View>
          </GradientHero>

          {feedback ? <BannerAlert tone={feedback.tone} message={feedback.text} /> : null}

          {loading ? (
            <ActivityIndicator size="large" color={COLORS.primary} style={{ marginTop: 32 }} />
          ) : (
            <>
              <View style={styles.grid}>
                <View style={[styles.statCard, SHADOW.soft]}>
                  <View style={[styles.statIcon, { backgroundColor: COLORS.primarySoft }]}>
                    <Ionicons name="people" size={17} color={COLORS.primary} />
                  </View>
                  <Text style={styles.statVal}>{counts.users}</Text>
                  <Text style={styles.statLbl}>Total Users</Text>
                </View>
                <View style={[styles.statCard, SHADOW.soft]}>
                  <View style={[styles.statIcon, { backgroundColor: COLORS.skyBg }]}>
                    <Ionicons name="medkit" size={17} color={COLORS.sky} />
                  </View>
                  <Text style={styles.statVal}>{counts.doctors}</Text>
                  <Text style={styles.statLbl}>Verified Doctors</Text>
                </View>
                <View style={[styles.statCard, SHADOW.soft]}>
                  <View style={[styles.statIcon, { backgroundColor: COLORS.indigoBg }]}>
                    <Ionicons name="business" size={17} color={COLORS.indigo} />
                  </View>
                  <Text style={styles.statVal}>{counts.facilities}</Text>
                  <Text style={styles.statLbl}>Hospitals &amp; Labs</Text>
                </View>
                <View style={[styles.statCard, SHADOW.soft]}>
                  <View style={[styles.statIcon, { backgroundColor: COLORS.amberBg }]}>
                    <Ionicons name="receipt" size={17} color={COLORS.amber} />
                  </View>
                  <Text style={[styles.statVal, { color: COLORS.primary }]}>{commissions.length}</Text>
                  <Text style={styles.statLbl}>Commission Ledgers</Text>
                </View>
              </View>

              <SectionTitle title={`Commission Ledgers (${filteredLedgers.length})`} />
              <View style={styles.filterRow}>
                {(['all', 'earned', 'settled', 'voided'] as const).map((st) => {
                  const active = statusFilter === st;
                  return (
                    <TouchableOpacity
                      key={st}
                      onPress={() => setStatusFilter(st)}
                      style={[styles.filterPill, active && styles.filterPillActive]}
                    >
                      <Text style={[styles.filterTxt, active && styles.filterTxtActive]}>
                        {st.charAt(0).toUpperCase() + st.slice(1)}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {filteredLedgers.length === 0 ? (
                <SurfaceCard><EmptyView icon="receipt-outline" title="No ledgers match this filter" /></SurfaceCard>
              ) : (
                filteredLedgers.slice(0, 15).map((l) => (
                  <SurfaceCard key={l.id} style={{ padding: 14 }}>
                    <View style={styles.rowBetween}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.title} numberOfLines={1}>{l.clinician?.fullName || 'Clinician Payout'}</Text>
                        <Text style={styles.meta}>{formatDate(l.createdAt)}</Text>
                      </View>
                      <StatusPill label={l.status} tone={statusTone(l.status)} />
                    </View>

                    <View style={styles.finGrid}>
                      <View style={styles.finCell}>
                        <Text style={styles.finLbl}>Gross</Text>
                        <Text style={styles.finVal} numberOfLines={1}>{formatPKR(l.grossAmount)}</Text>
                      </View>
                      <View style={styles.finCell}>
                        <Text style={styles.finLbl}>Fee ({l.commissionRate || rate}%)</Text>
                        <Text style={styles.finVal} numberOfLines={1}>{formatPKR(l.commissionAmount)}</Text>
                      </View>
                      <View style={styles.finCell}>
                        <Text style={styles.finLbl}>Payout</Text>
                        <Text style={[styles.finVal, { color: COLORS.primary }]} numberOfLines={1}>
                          {formatPKR(l.clinicianPayout)}
                        </Text>
                      </View>
                    </View>

                    {l.status === 'earned' && (
                      <ActionButton title="Mark Payout Settled" icon="checkmark-circle-outline" size="sm" onPress={() => settle(l.id)} style={{ marginTop: 10 }} />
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
  heroEyebrow: { fontSize: 10.5, fontWeight: '800', color: '#5EEAD4', letterSpacing: 1 },
  heroTitle: { fontSize: 23, fontWeight: '800', color: '#FFFFFF', letterSpacing: -0.4, marginTop: 2 },
  rateBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderRadius: 14,
    padding: 12,
    marginTop: 12,
  },
  rateLbl: { fontSize: 11, color: 'rgba(255,255,255,0.78)', fontWeight: '600' },
  rateVal: { fontSize: 13.5, fontWeight: '800', color: '#FFFFFF', marginTop: 2 },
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
  statVal: { fontSize: 22, fontWeight: '800', color: COLORS.ink, marginTop: 8 },
  filterRow: { flexDirection: 'row', gap: 7, marginBottom: 12 },
  filterPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  filterPillActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  filterTxt: { fontSize: 12, fontWeight: '700', color: COLORS.muted },
  filterTxtActive: { color: '#FFFFFF' },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  title: { fontSize: 14.5, fontWeight: '800', color: COLORS.ink },
  meta: { fontSize: 11.5, color: COLORS.muted, marginTop: 2 },
  finGrid: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 10,
    backgroundColor: COLORS.surfaceSubtle,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 9,
  },
  finCell: { flex: 1 },
  finLbl: { fontSize: 10.5, fontWeight: '700', color: COLORS.muted },
  finVal: { fontSize: 12, fontWeight: '800', color: COLORS.ink, marginTop: 2, fontVariant: ['tabular-nums'] },
});
