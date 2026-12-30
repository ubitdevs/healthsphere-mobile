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
import { adminApi } from '../api/endpoints';
import { COLORS } from '../theme/theme';
import {
  ActionButton,
  BannerAlert,
  EmptyView,
  GradientHero,
  ScreenContainer,
  SectionGroup,
  StatusPill,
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
          {/* Compact Governance Hero */}
          <GradientHero style={{ marginTop: 12, marginBottom: 4 }}>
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

          {feedback ? <View style={{ marginTop: 10 }}><BannerAlert tone={feedback.tone} message={feedback.text} /></View> : null}

          {loading ? (
            <ActivityIndicator size="large" color={COLORS.primary} style={{ marginTop: 32 }} />
          ) : (
            <>
              {/* Clean Unified 2x2 Snapshot Card */}
              <SectionGroup title="Platform Snapshot">
                <View style={styles.kpiRow}>
                  <View style={[styles.kpiCell, styles.kpiRightBorder]}>
                    <Text style={styles.kpiVal}>{counts.users}</Text>
                    <Text style={styles.kpiLbl}>Total Users</Text>
                  </View>
                  <View style={styles.kpiCell}>
                    <Text style={styles.kpiVal}>{counts.doctors}</Text>
                    <Text style={styles.kpiLbl}>Verified Doctors</Text>
                  </View>
                </View>
                <View style={[styles.kpiRow, styles.kpiTopBorder]}>
                  <View style={[styles.kpiCell, styles.kpiRightBorder]}>
                    <Text style={styles.kpiVal}>{counts.facilities}</Text>
                    <Text style={styles.kpiLbl}>Hospitals &amp; Labs</Text>
                  </View>
                  <View style={styles.kpiCell}>
                    <Text style={[styles.kpiVal, { color: COLORS.primary }]}>{commissions.length}</Text>
                    <Text style={styles.kpiLbl}>Ledgers</Text>
                  </View>
                </View>
              </SectionGroup>

              {/* Commission Ledgers Section */}
              <SectionGroup title={`Commission Ledgers (${filteredLedgers.length})`}>
                <View style={styles.filterBar}>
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
                  <EmptyView icon="receipt-outline" title="No ledgers match this filter" />
                ) : (
                  filteredLedgers.slice(0, 15).map((l) => (
                    <View key={l.id} style={styles.ledgerRow}>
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
                    </View>
                  ))
                )}
              </SectionGroup>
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
  heroEyebrow: { fontSize: 10.5, fontWeight: '800', color: '#5EEAD4', letterSpacing: 1 },
  heroTitle: { fontSize: 22, fontWeight: '800', color: '#FFFFFF', letterSpacing: -0.4, marginTop: 2 },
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
  kpiRow: { flexDirection: 'row' },
  kpiTopBorder: { borderTopWidth: 1, borderTopColor: COLORS.divider },
  kpiRightBorder: { borderRightWidth: 1, borderRightColor: COLORS.divider },
  kpiCell: { flex: 1, paddingVertical: 16, paddingHorizontal: 16 },
  kpiVal: { fontSize: 24, fontWeight: '800', color: COLORS.ink, letterSpacing: -0.5 },
  kpiLbl: { fontSize: 12, fontWeight: '600', color: COLORS.muted, marginTop: 2 },
  filterBar: {
    flexDirection: 'row',
    gap: 7,
    padding: 12,
    backgroundColor: COLORS.surfaceSubtle,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
  },
  filterPill: {
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  filterPillActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  filterTxt: { fontSize: 11.5, fontWeight: '700', color: COLORS.muted },
  filterTxtActive: { color: '#FFFFFF' },
  ledgerRow: { padding: 14, borderTopWidth: 1, borderTopColor: COLORS.divider },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  title: { fontSize: 14.5, fontWeight: '800', color: COLORS.ink },
  meta: { fontSize: 11.5, color: COLORS.muted, marginTop: 2 },
  finGrid: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 10,
    backgroundColor: COLORS.surfaceSubtle,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 9,
  },
  finCell: { flex: 1 },
  finLbl: { fontSize: 10.5, fontWeight: '700', color: COLORS.muted },
  finVal: { fontSize: 12, fontWeight: '800', color: COLORS.ink, marginTop: 2, fontVariant: ['tabular-nums'] },
});
