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
import { adminApi } from '../api/endpoints';
import { COLORS } from '../theme/theme';
import {
  ActionButton,
  EmptyView,
  MobileHeader,
  ScreenContainer,
  SectionTitle,
  StatusPill,
  SurfaceCard,
} from '../components/UI';

export default function AdminHomeScreen() {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [metrics, setMetrics] = useState<any>(null);
  const [settings, setSettings] = useState<any>(null);
  const [commissions, setCommissions] = useState<any[]>([]);

  const load = useCallback(async () => {
    try {
      const [m, s, c] = await Promise.all([
        adminApi.metrics().catch(() => ({ data: null })),
        adminApi.settings().catch(() => ({ data: null })),
        adminApi.commissions().catch(() => ({ data: [] })),
      ]);
      setMetrics(m.data);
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
      Alert.alert('Settled', 'Commission payout marked as settled.');
      load();
    } catch {
      Alert.alert('Error', 'Unable to settle this ledger entry.');
    }
  };

  const toggleRate = () => {
    const nextRate = (settings?.commissionRatePct ?? 15) === 15 ? 12 : 15;
    adminApi
      .updateSettings({ commissionRatePct: nextRate })
      .then(() => {
        Alert.alert('Updated', `Global platform commission set to ${nextRate}%.`);
        load();
      })
      .catch(() => Alert.alert('Error', 'Could not update commission rate.'));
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
            eyebrow="Admin Governance"
            title="Operations"
            subtitle={`Active Commission: ${settings?.commissionRatePct ?? 15}% (${settings?.currency || 'PKR'})`}
            right={
              <ActionButton
                title={`${(settings?.commissionRatePct ?? 15) === 15 ? '15% → 12%' : '12% → 15%'}`}
                variant="tonal"
                size="sm"
                onPress={toggleRate}
              />
            }
          />

          {loading ? (
            <ActivityIndicator size="large" color={COLORS.primary} style={{ marginTop: 32 }} />
          ) : (
            <>
              <View style={styles.grid}>
                <SurfaceCard style={styles.statCard}>
                  <Text style={styles.statLbl}>Total Users</Text>
                  <Text style={styles.statVal}>{metrics?.totals?.users ?? metrics?.users ?? '--'}</Text>
                </SurfaceCard>
                <SurfaceCard style={styles.statCard}>
                  <Text style={styles.statLbl}>Doctors</Text>
                  <Text style={styles.statVal}>{metrics?.totals?.clinicians ?? metrics?.clinicians ?? '--'}</Text>
                </SurfaceCard>
                <SurfaceCard style={styles.statCard}>
                  <Text style={styles.statLbl}>Hospitals &amp; Labs</Text>
                  <Text style={styles.statVal}>{metrics?.totals?.facilities ?? metrics?.facilities ?? '--'}</Text>
                </SurfaceCard>
                <SurfaceCard style={styles.statCard}>
                  <Text style={styles.statLbl}>Ledgers</Text>
                  <Text style={[styles.statVal, { color: COLORS.primary }]}>{commissions.length}</Text>
                </SurfaceCard>
              </View>

              <SectionTitle title="Commission Ledgers (PKR)" />
              {commissions.length === 0 ? (
                <SurfaceCard><EmptyView icon="receipt-outline" title="No ledger entries yet" /></SurfaceCard>
              ) : (
                commissions.slice(0, 12).map((l) => (
                  <SurfaceCard key={l.id}>
                    <View style={styles.rowBetween}>
                      <Text style={styles.title}>{l.clinician?.fullName || 'Clinician Payout'}</Text>
                      <StatusPill
                        label={l.status}
                        tone={l.status === 'settled' ? 'emerald' : l.status === 'earned' ? 'sky' : 'amber'}
                      />
                    </View>
                    <Text style={styles.meta}>
                      Gross: PKR {l.grossAmount} · Platform ({l.commissionRate}%): PKR {l.commissionAmount} · Payout: PKR {l.clinicianPayout}
                    </Text>
                    {l.status === 'earned' && (
                      <ActionButton title="Mark Payout Settled" size="sm" onPress={() => settle(l.id)} style={{ marginTop: 12 }} />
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
  statVal: { fontSize: 22, fontWeight: '800', color: COLORS.ink, marginTop: 6 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  title: { fontSize: 15.5, fontWeight: '700', color: COLORS.ink, flex: 1 },
  meta: { fontSize: 12.5, color: COLORS.muted, marginTop: 4 },
});
