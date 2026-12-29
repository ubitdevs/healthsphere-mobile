import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { adminApi, facilitiesApi } from '../api/endpoints';
import { COLORS, SHADOW } from '../theme/theme';
import {
  ActionButton,
  EmptyView,
  FilledInput,
  MobileHeader,
  ScreenContainer,
  SheetHandle,
  StatusPill,
  SurfaceCard,
} from '../components/UI';

const RESOURCES = [
  ['users', 'Users'],
  ['clinicians', 'Doctors'],
  ['facilities', 'Facilities'],
  ['appointments', 'Visits'],
  ['contact-messages', 'Inquiries'],
  ['medical-records', 'Records'],
  ['lab-results', 'Labs'],
  ['documents', 'OCR Docs'],
  ['insights', 'Insights'],
  ['chat-sessions', 'AI Chats'],
] as const;

export default function AdminExplorerScreen() {
  const [resKey, setResKey] = useState<string>('users');
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [facModal, setFacModal] = useState(false);
  const [facName, setFacName] = useState('');
  const [facCity, setFacCity] = useState('Karachi');
  const [facType, setFacType] = useState('hospital');
  const [savingFac, setSavingFac] = useState(false);

  const load = useCallback(
    async (key = resKey) => {
      setLoading(true);
      try {
        const r = await adminApi.resource(key);
        const list = Array.isArray(r.data) ? r.data : r.data?.data || r.data?.items || [];
        setItems(list);
      } catch {
        setItems([]);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [resKey],
  );

  useEffect(() => {
    load(resKey);
  }, [resKey, load]);

  const toggleUser = async (u: any) => {
    try {
      await adminApi.setUserStatus(u.id, !u.isActive);
      load(resKey);
    } catch {
      Alert.alert('Error', 'Unable to update user status.');
    }
  };

  const toggleFacility = async (f: any) => {
    try {
      await facilitiesApi.setStatus(f.id, !f.isActive);
      load(resKey);
    } catch {
      Alert.alert('Error', 'Unable to update facility status.');
    }
  };

  const createFacility = async () => {
    if (!facName.trim()) return;
    setSavingFac(true);
    try {
      await facilitiesApi.create({ name: facName.trim(), city: facCity.trim() || 'Karachi', type: facType });
      setFacModal(false);
      setFacName('');
      setResKey('facilities');
      load('facilities');
    } catch {
      Alert.alert('Error', 'Could not create facility.');
    } finally {
      setSavingFac(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} tintColor={COLORS.primary} onRefresh={() => { setRefreshing(true); load(resKey); }} />
        }
      >
        <ScreenContainer>
          <MobileHeader
            eyebrow="Platform Directory"
            title="Resource Explorer"
            right={
              <TouchableOpacity onPress={() => setFacModal(true)} style={[styles.fabMini, SHADOW.floating]}>
                <Ionicons name="add" size={22} color="#FFFFFF" />
              </TouchableOpacity>
            }
          />

          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabs}>
            {RESOURCES.map(([k, lbl]) => (
              <TouchableOpacity
                key={k}
                onPress={() => setResKey(k)}
                style={[styles.pill, SHADOW.soft, resKey === k && styles.pillActive]}
              >
                <Text style={[styles.pillTxt, resKey === k && styles.pillTxtActive]}>{lbl}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          {loading ? (
            <ActivityIndicator size="large" color={COLORS.primary} style={{ marginTop: 32 }} />
          ) : items.length === 0 ? (
            <SurfaceCard><EmptyView icon="layers-outline" title="No records found" /></SurfaceCard>
          ) : (
            items.slice(0, 30).map((it, idx) => (
              <SurfaceCard key={it.id || idx}>
                <View style={styles.rowBetween}>
                  <Text style={styles.title} numberOfLines={1}>
                    {it.fullName || it.name || it.email || it.title || it.testName || it.fileName || it.bookingReference || 'Record'}
                  </Text>
                  <StatusPill
                    label={String(it.role || it.status || it.type || (it.isActive === false ? 'inactive' : 'active'))}
                    tone={it.isActive === false || it.status === 'cancelled' ? 'rose' : 'teal'}
                  />
                </View>
                <Text style={styles.meta} numberOfLines={2}>
                  {it.specialty || it.organization || it.city || it.insightText || it.message || it.reason || it.email || ''}
                </Text>
                {resKey === 'users' && (
                  <ActionButton
                    title={it.isActive ? 'Deactivate User' : 'Activate User'}
                    variant={it.isActive ? 'danger' : 'tonal'}
                    size="sm"
                    onPress={() => toggleUser(it)}
                    style={{ marginTop: 10 }}
                  />
                )}
                {resKey === 'facilities' && (
                  <ActionButton
                    title={it.isActive ? 'Disable Facility' : 'Enable Facility'}
                    variant={it.isActive ? 'danger' : 'tonal'}
                    size="sm"
                    onPress={() => toggleFacility(it)}
                    style={{ marginTop: 10 }}
                  />
                )}
                {resKey === 'contact-messages' && it.status !== 'resolved' && (
                  <ActionButton
                    title="Mark Resolved"
                    size="sm"
                    onPress={async () => {
                      await adminApi.updateContactStatus(it.id, 'resolved');
                      load(resKey);
                    }}
                    style={{ marginTop: 10 }}
                  />
                )}
              </SurfaceCard>
            ))
          )}
        </ScreenContainer>
      </ScrollView>

      <Modal visible={facModal} transparent animationType="slide" onRequestClose={() => setFacModal(false)}>
        <View style={styles.backdrop}>
          <View style={styles.sheet}>
            <SheetHandle />
            <Text style={styles.sheetTitle}>Add Healthcare Facility</Text>
            <FilledInput label="Facility Name" value={facName} onChangeText={setFacName} placeholder="e.g. Patel Hospital" />
            <FilledInput label="City" value={facCity} onChangeText={setFacCity} placeholder="Karachi / Lahore / Islamabad" />
            <Text style={styles.lbl}>Facility Type</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
              {['hospital', 'lab', 'clinic', 'pharmacy'].map((t) => (
                <TouchableOpacity key={t} onPress={() => setFacType(t)} style={[styles.pill, facType === t && styles.pillActive]}>
                  <Text style={[styles.pillTxt, facType === t && styles.pillTxtActive]}>{t}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <ActionButton title="Cancel" variant="outline" size="md" onPress={() => setFacModal(false)} style={{ flex: 1 }} />
              <ActionButton title="Create" size="md" onPress={createFacility} loading={savingFac} style={{ flex: 1 }} />
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  scroll: { paddingBottom: 28 },
  fabMini: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabs: { gap: 8, paddingBottom: 16 },
  pill: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 999, backgroundColor: COLORS.surface },
  pillActive: { backgroundColor: COLORS.primary },
  pillTxt: { fontSize: 12.5, fontWeight: '700', color: COLORS.inkSecondary },
  pillTxtActive: { color: '#FFFFFF' },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  title: { fontSize: 15, fontWeight: '700', color: COLORS.ink, flex: 1 },
  meta: { fontSize: 12.5, color: COLORS.muted, marginTop: 4 },
  lbl: { fontSize: 12.5, fontWeight: '700', color: COLORS.inkSecondary, marginBottom: 8 },
  backdrop: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.45)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: COLORS.surface, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 22 },
  sheetTitle: { fontSize: 20, fontWeight: '800', color: COLORS.ink, marginBottom: 14 },
});
