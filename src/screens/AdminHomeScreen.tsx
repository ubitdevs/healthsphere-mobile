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
  Badge,
  Card,
  EmptyState,
  PageHero,
  PrimaryButton,
  ScreenContainer,
  SectionHeader,
  TopBar,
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
      await adminApi.settleCommission(id, 'Settled via HealthSphere Mobile Admin');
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
      .catch(() => Alert.alert('Error', 'Could not update commission setting.'));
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
          <TopBar roleLabel="Admin" />

          <PageHero
            title="Platform Operations"
            subtitle={`Global Commission Rate: ${settings?.commissionRatePct ?? 15}% (${settings?.currency || 'PKR'})`}
            badge="Governance & Ledger"
            footer={
              <PrimaryButton
                title={`Switch Commission Rate (${(settings?.commissionRatePct ?? 15) === 15 ? '15% → 12%' : '12% → 15%'})`}
                variant="secondary"
                size="sm"
                icon="options-outline"
                onPress={toggleRate}
              />
            }
          />

          {loading ? (
            <ActivityIndicator size="large" color={COLORS.primary} style={{ marginTop: 32 }} />
          ) : (
            <>
              <View style={styles.grid}>
                <Card style={styles.statCard}>
                  <Text style={styles.statLbl}>Live Users</Text>
                  <Text style={styles.statVal}>{metrics?.totals?.users ?? metrics?.users ?? '--'}</Text>
                </Card>
                <Card style={styles.statCard}>
                  <Text style={styles.statLbl}>Clinicians</Text>
                  <Text style={styles.statVal}>{metrics?.totals?.clinicians ?? metrics?.clinicians ?? '--'}</Text>
                </Card>
                <Card style={styles.statCard}>
                  <Text style={styles.statLbl}>Hospitals &amp; Labs</Text>
                  <Text style={styles.statVal}>{metrics?.totals?.facilities ?? metrics?.facilities ?? '--'}</Text>
                </Card>
                <Card style={styles.statCard}>
                  <Text style={styles.statLbl}>Ledger Entries</Text>
                  <Text style={[styles.statVal, { color: COLORS.primary }]}>{commissions.length}</Text>
                </Card>
              </View>

              <SectionHeader title="Commission Ledgers (PKR)" />
              {commissions.length === 0 ? (
                <Card>
                  <EmptyState title="No commission ledgers yet" icon="receipt-outline" />
                </Card>
              ) : (
                commissions.slice(0, 12).map((l) => (
                  <Card key={l.id}>
                    <View style={styles.rowBetween}>
                      <Text style={styles.itemTitle}>{l.clinician?.fullName || 'Clinician Payout'}</Text>
                      <Badge
                        label={l.status}
                        tone={l.status === 'settled' ? 'green' : l.status === 'earned' ? 'blue' : 'amber'}
                      />
                    </View>
                    <Text style={styles.meta}>
                      Gross: PKR {l.grossAmount} · Platform ({l.commissionRate}%): PKR {l.commissionAmount} · Payout: PKR {l.clinicianPayout}
                    </Text>
                    {l.status === 'earned' && (
                      <PrimaryButton
                        title="Mark Payout Settled"
                        size="sm"
                        icon="checkmark-circle-outline"
                        onPress={() => settle(l.id)}
                        style={{ marginTop: 10 }}
                      />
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
  statVal: { fontSize: 20, fontWeight: '800', color: COLORS.ink, marginTop: 4 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  itemTitle: { fontSize: 14.5, fontWeight: '700', color: COLORS.ink, flex: 1 },
  meta: { fontSize: 12, color: COLORS.muted, marginTop: 4 },
});
