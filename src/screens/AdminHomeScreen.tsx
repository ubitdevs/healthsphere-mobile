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
import { adminApi } from '../api/endpoints';
import { COLORS, SHADOW } from '../theme/theme';
import { Badge, Card, ScreenContainer, SectionHeader } from '../components/UI';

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

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={
          <RefreshControl refreshing={refreshing} tintColor={COLORS.primary} onRefresh={() => { setRefreshing(true); load(); }} />
        }
      >
        <ScreenContainer>
          <LinearGradient colors={['#0F172A', COLORS.primaryDark]} style={[styles.hero, SHADOW.elevated]}>
            <Text style={styles.eyebrow}>ADMIN GOVERNANCE &amp; LEDGER</Text>
            <Text style={styles.heroName}>HealthSphere Operations</Text>
            <Text style={styles.heroMeta}>
              Commission Rate: {settings?.commissionRatePct ?? 15}% ({settings?.currency || 'PKR'})
            </Text>
            <TouchableOpacity
              onPress={() => {
                const nextRate = (settings?.commissionRatePct ?? 15) === 15 ? 12 : 15;
                adminApi.updateSettings({ commissionRatePct: nextRate }).then(() => {
                  Alert.alert('Updated', `Global platform commission set to ${nextRate}%.`);
                  load();
                }).catch(() => Alert.alert('Error', 'Could not update commission setting.'));
              }}
              style={{ marginTop: 10, alignSelf: 'flex-start', backgroundColor: 'rgba(20,184,166,0.25)', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8 }}
            >
              <Text style={{ color: '#CCFBF1', fontSize: 11.5, fontWeight: '700' }}>
                Toggle Rate (15% ↔ 12%)
              </Text>
            </TouchableOpacity>
          </LinearGradient>

          {loading ? (
            <ActivityIndicator size="large" color={COLORS.primary} style={{ marginTop: 32 }} />
          ) : (
            <>
              <View style={styles.grid}>
                <Card style={styles.statCard}>
                  <Text style={styles.statVal}>{metrics?.totals?.users ?? metrics?.users ?? '--'}</Text>
                  <Text style={styles.statLbl}>Live Users</Text>
                </Card>
                <Card style={styles.statCard}>
                  <Text style={styles.statVal}>{metrics?.totals?.clinicians ?? metrics?.clinicians ?? '--'}</Text>
                  <Text style={styles.statLbl}>Clinicians</Text>
                </Card>
                <Card style={styles.statCard}>
                  <Text style={styles.statVal}>{metrics?.totals?.facilities ?? metrics?.facilities ?? '--'}</Text>
                  <Text style={styles.statLbl}>Hospitals/Labs</Text>
                </Card>
                <Card style={styles.statCard}>
                  <Text style={styles.statVal}>{commissions.length}</Text>
                  <Text style={styles.statLbl}>Commission Ledgers</Text>
                </Card>
              </View>

              <SectionHeader title="Commission Ledgers (PKR)" />
              {commissions.slice(0, 12).map((l) => (
                <Card key={l.id}>
                  <View style={styles.rowBetween}>
                    <Text style={styles.itemTitle}>{l.clinician?.fullName || 'Clinician Payout'}</Text>
                    <Badge
                      label={l.status}
                      tone={l.status === 'settled' ? 'green' : l.status === 'earned' ? 'blue' : 'amber'}
                    />
                  </View>
                  <Text style={styles.meta}>
                    Gross: PKR {l.grossAmount} • Platform ({l.commissionRate}%): PKR {l.commissionAmount} • Payout: PKR {l.clinicianPayout}
                  </Text>
                  {l.status === 'earned' && (
                    <TouchableOpacity onPress={() => settle(l.id)} style={styles.settleBtn}>
                      <Text style={styles.settleTxt}>Mark Settled</Text>
                    </TouchableOpacity>
                  )}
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
  hero: { borderRadius: 22, padding: 20, marginBottom: 14 },
  eyebrow: { fontSize: 10, fontWeight: '800', color: COLORS.accent, letterSpacing: 1 },
  heroName: { fontSize: 22, fontWeight: '900', color: '#FFFFFF', marginTop: 4 },
  heroMeta: { fontSize: 12.5, color: COLORS.primaryLight, marginTop: 4 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  statCard: { width: '48.2%' },
  statVal: { fontSize: 20, fontWeight: '900', color: COLORS.primary },
  statLbl: { fontSize: 12, color: COLORS.muted, marginTop: 3 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  itemTitle: { fontSize: 14, fontWeight: '800', color: COLORS.ink, flex: 1 },
  meta: { fontSize: 12, color: COLORS.muted, marginTop: 4 },
  settleBtn: { marginTop: 10, backgroundColor: COLORS.success, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10, alignSelf: 'flex-start' },
  settleTxt: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
});
