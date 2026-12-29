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
import { COLORS } from '../theme/theme';
import {
  Badge,
  Card,
  EmptyState,
  InputField,
  PageHero,
  PrimaryButton,
  ScreenContainer,
  TopBar,
} from '../components/UI';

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
          <RefreshControl
            refreshing={refreshing}
            tintColor={COLORS.primary}
            onRefresh={() => {
              setRefreshing(true);
              load(resKey);
            }}
          />
        }
      >
        <ScreenContainer>
          <TopBar roleLabel="Explorer" />

          <PageHero
            title="Resource Explorer"
            subtitle="Inspect and govern all 10 live PostgreSQL clinical and marketplace collections."
            footer={
              <PrimaryButton
                title="Add Healthcare Facility"
                icon="add-outline"
                size="sm"
                onPress={() => setFacModal(true)}
              />
            }
          />

          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabs}>
            {RESOURCES.map(([k, lbl]) => (
              <TouchableOpacity
                key={k}
                onPress={() => setResKey(k)}
                style={[styles.pill, resKey === k && styles.pillActive]}
              >
                <Text style={[styles.pillTxt, resKey === k && styles.pillTxtActive]}>{lbl}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          {loading ? (
            <ActivityIndicator size="large" color={COLORS.primary} style={{ marginTop: 32 }} />
          ) : items.length === 0 ? (
            <Card>
              <EmptyState title="No records found" icon="layers-outline" />
            </Card>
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
                  <PrimaryButton
                    title={it.isActive ? 'Deactivate User' : 'Activate User'}
                    variant={it.isActive ? 'danger' : 'secondary'}
                    size="sm"
                    onPress={() => toggleUser(it)}
                    style={{ marginTop: 10 }}
                  />
                )}
                {resKey === 'facilities' && (
                  <PrimaryButton
                    title={it.isActive ? 'Disable Facility' : 'Enable Facility'}
                    variant={it.isActive ? 'danger' : 'secondary'}
                    size="sm"
                    onPress={() => toggleFacility(it)}
                    style={{ marginTop: 10 }}
                  />
                )}
                {resKey === 'contact-messages' && it.status !== 'resolved' && (
                  <PrimaryButton
                    title="Mark Resolved"
                    size="sm"
                    onPress={async () => {
                      await adminApi.updateContactStatus(it.id, 'resolved');
                      load(resKey);
                    }}
                    style={{ marginTop: 10 }}
                  />
                )}
              </Card>
            ))
          )}
        </ScreenContainer>
      </ScrollView>

      <Modal visible={facModal} transparent animationType="slide" onRequestClose={() => setFacModal(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Add Healthcare Facility</Text>
              <TouchableOpacity onPress={() => setFacModal(false)}>
                <Ionicons name="close" size={22} color={COLORS.muted} />
              </TouchableOpacity>
            </View>
            <InputField label="Facility Name" value={facName} onChangeText={setFacName} placeholder="e.g. Patel Hospital" />
            <InputField label="City" value={facCity} onChangeText={setFacCity} placeholder="Karachi / Lahore / Islamabad" />
            <Text style={styles.fieldLabel}>Facility Type</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 14 }}>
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
  scroll: { paddingBottom: 24 },
  tabs: { gap: 7, paddingBottom: 12 },
  pill: {
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  pillActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  pillTxt: { fontSize: 12, fontWeight: '600', color: COLORS.inkSecondary },
  pillTxtActive: { color: '#FFFFFF', fontWeight: '700' },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  itemTitle: { fontSize: 14.5, fontWeight: '700', color: COLORS.ink, flex: 1 },
  meta: { fontSize: 12, color: COLORS.muted, marginTop: 4 },
  fieldLabel: { fontSize: 12.5, fontWeight: '600', color: COLORS.inkSecondary, marginBottom: 6 },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.45)', justifyContent: 'flex-end' },
  modalCard: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    borderTopWidth: 1,
    borderColor: COLORS.border,
  },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  modalTitle: { fontSize: 17, fontWeight: '700', color: COLORS.ink },
});
