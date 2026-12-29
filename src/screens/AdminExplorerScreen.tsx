import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { adminApi, facilitiesApi } from '../api/endpoints';
import { COLORS } from '../theme/theme';
import { Badge, Card, EmptyState, PrimaryButton, ScreenContainer } from '../components/UI';

const RESOURCES = [
  ['users', 'Users'],
  ['clinicians', 'Clinicians'],
  ['facilities', 'Facilities'],
  ['appointments', 'Appointments'],
  ['contact-messages', 'Inquiries'],
  ['medical-records', 'Records'],
  ['lab-results', 'Labs'],
  ['documents', 'Documents'],
  ['insights', 'AI Insights'],
  ['chat-sessions', 'AI Chats'],
] as const;

export default function AdminExplorerScreen() {
  const [resKey, setResKey] = useState<string>('users');
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Add Facility modal
  const [facModal, setFacModal] = useState(false);
  const [facName, setFacName] = useState('');
  const [facCity, setFacCity] = useState('Karachi');
  const [facType, setFacType] = useState('hospital');
  const [savingFac, setSavingFac] = useState(false);

  const load = useCallback(async (key = resKey) => {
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
  }, [resKey]);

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
        refreshControl={
          <RefreshControl refreshing={refreshing} tintColor={COLORS.primary} onRefresh={() => { setRefreshing(true); load(resKey); }} />
        }
      >
        <ScreenContainer>
          <View style={styles.rowBetween}>
            <Text style={styles.title}>Admin Resource Explorer</Text>
            <TouchableOpacity onPress={() => setFacModal(true)} style={styles.addBtn}>
              <Text style={styles.addBtnTxt}>+ Facility</Text>
            </TouchableOpacity>
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabs}>
            {RESOURCES.map(([k, lbl]) => (
              <TouchableOpacity key={k} onPress={() => setResKey(k)} style={[styles.pill, resKey === k && styles.pillActive]}>
                <Text style={[styles.pillTxt, resKey === k && styles.pillTxtActive]}>{lbl}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          {loading ? (
            <ActivityIndicator size="large" color={COLORS.primary} style={{ marginTop: 32 }} />
          ) : items.length === 0 ? (
            <Card><EmptyState title="No items found" /></Card>
          ) : (
            items.slice(0, 30).map((it, idx) => (
              <Card key={it.id || idx}>
                <View style={styles.rowBetween}>
                  <Text style={styles.itemTitle} numberOfLines={1}>
                    {it.fullName || it.name || it.email || it.title || it.testName || it.fileName || it.bookingReference || 'Record'}
                  </Text>
                  <Badge
                    label={String(it.role || it.status || it.type || (it.isActive === false ? 'inactive' : 'active'))}
                    tone={it.isActive === false || it.status === 'cancelled' ? 'red' : 'teal'}
                  />
                </View>
                <Text style={styles.meta} numberOfLines={2}>
                  {it.specialty || it.organization || it.city || it.insightText || it.message || it.reason || it.email || ''}
                </Text>
                {resKey === 'users' && (
                  <TouchableOpacity onPress={() => toggleUser(it)} style={styles.actionBtn}>
                    <Text style={styles.actionTxt}>{it.isActive ? 'Deactivate User' : 'Activate User'}</Text>
                  </TouchableOpacity>
                )}
                {resKey === 'facilities' && (
                  <TouchableOpacity onPress={() => toggleFacility(it)} style={styles.actionBtn}>
                    <Text style={styles.actionTxt}>{it.isActive ? 'Disable Facility' : 'Enable Facility'}</Text>
                  </TouchableOpacity>
                )}
                {resKey === 'contact-messages' && it.status !== 'resolved' && (
                  <TouchableOpacity
                    onPress={async () => {
                      await adminApi.updateContactStatus(it.id, 'resolved');
                      load(resKey);
                    }}
                    style={styles.actionBtn}
                  >
                    <Text style={styles.actionTxt}>Mark Resolved</Text>
                  </TouchableOpacity>
                )}
              </Card>
            ))
          )}
        </ScreenContainer>
      </ScrollView>

      <Modal visible={facModal} transparent animationType="slide" onRequestClose={() => setFacModal(false)}>
        <View style={styles.modalBg}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Add Healthcare Facility</Text>
            <TextInput value={facName} onChangeText={setFacName} placeholder="Facility Name (e.g. Patel Hospital)" style={styles.input} />
            <TextInput value={facCity} onChangeText={setFacCity} placeholder="City (Karachi / Lahore / Islamabad)" style={styles.input} />
            <View style={{ flexDirection: 'row', gap: 6 }}>
              {['hospital', 'lab', 'clinic', 'pharmacy'].map((t) => (
                <TouchableOpacity key={t} onPress={() => setFacType(t)} style={[styles.pill, facType === t && styles.pillActive]}>
                  <Text style={[styles.pillTxt, facType === t && styles.pillTxtActive]}>{t}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <PrimaryButton title="Cancel" variant="secondary" onPress={() => setFacModal(false)} style={{ flex: 1 }} />
              <PrimaryButton title="Create Facility" onPress={createFacility} loading={savingFac} style={{ flex: 1 }} />
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  scroll: { paddingVertical: 14, paddingBottom: 32 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  title: { fontSize: 20, fontWeight: '900', color: COLORS.ink },
  addBtn: { backgroundColor: COLORS.primary, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 10 },
  addBtnTxt: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  tabs: { gap: 8, paddingVertical: 12 },
  pill: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999, backgroundColor: COLORS.surface, borderWidth: 1, borderColor: COLORS.border },
  pillActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  pillTxt: { fontSize: 12, fontWeight: '700', color: COLORS.inkSecondary },
  pillTxtActive: { color: '#FFFFFF' },
  itemTitle: { fontSize: 14, fontWeight: '800', color: COLORS.ink, flex: 1 },
  meta: { fontSize: 12, color: COLORS.muted, marginTop: 4 },
  actionBtn: { marginTop: 8, alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8, backgroundColor: COLORS.primarySoft },
  actionTxt: { fontSize: 11.5, fontWeight: '700', color: COLORS.primary },
  modalBg: { flex: 1, backgroundColor: 'rgba(15,23,42,0.55)', justifyContent: 'flex-end' },
  modalCard: { backgroundColor: COLORS.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, gap: 12 },
  modalTitle: { fontSize: 18, fontWeight: '900', color: COLORS.ink },
  input: { borderWidth: 1, borderColor: COLORS.border, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14, color: COLORS.ink, backgroundColor: COLORS.surfaceAlt },
});
