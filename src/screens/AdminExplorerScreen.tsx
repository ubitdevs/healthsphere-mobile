import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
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
import { useAuth } from '../contexts/AuthContext';
import { COLORS, SHADOW } from '../theme/theme';
import {
  ActionButton,
  BannerAlert,
  EmptyView,
  FilledInput,
  MobileHeader,
  ScreenContainer,
  SearchBar,
  SheetHandle,
  StatusPill,
  SurfaceCard,
} from '../components/UI';
import { formatDate, formatEnum, formatPKR, statusTone } from '../utils/format';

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
  const { user: currentUser } = useAuth();
  const [resKey, setResKey] = useState<string>('users');
  const [items, setItems] = useState<any[]>([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [feedback, setFeedback] = useState<{ tone: 'emerald' | 'rose'; text: string } | null>(null);

  const [facModal, setFacModal] = useState(false);
  const [facName, setFacName] = useState('');
  const [facCity, setFacCity] = useState('');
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
    setQuery('');
    load(resKey);
  }, [resKey, load]);

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter((it) => JSON.stringify(it).toLowerCase().includes(q));
  }, [items, query]);

  const toggleUser = async (u: any) => {
    try {
      await adminApi.setUserStatus(u.id, !u.isActive);
      setFeedback({ tone: 'emerald', text: `User ${u.isActive ? 'deactivated' : 'activated'}.` });
      load(resKey);
    } catch {
      setFeedback({ tone: 'rose', text: 'Unable to update user status.' });
    }
  };

  const toggleFacility = async (f: any) => {
    try {
      await facilitiesApi.setStatus(f.id, !f.isActive);
      setFeedback({ tone: 'emerald', text: `Facility ${f.isActive ? 'disabled' : 'enabled'}.` });
      load(resKey);
    } catch {
      setFeedback({ tone: 'rose', text: 'Unable to update facility status.' });
    }
  };

  const createFacility = async () => {
    if (!facName.trim()) return;
    setSavingFac(true);
    try {
      await facilitiesApi.create({ name: facName.trim(), city: facCity.trim() || 'Karachi', type: facType });
      setFacModal(false);
      setFacName('');
      setFacCity('');
      setResKey('facilities');
      setFeedback({ tone: 'emerald', text: 'New healthcare facility added.' });
      load('facilities');
    } catch {
      setFeedback({ tone: 'rose', text: 'Could not create facility.' });
    } finally {
      setSavingFac(false);
    }
  };

  const renderPrimaryTitle = (it: any) => {
    if (resKey === 'users') {
      return (
        it.patient?.fullName ||
        it.clinician?.fullName ||
        (it.role === 'admin' ? 'Platform Administrator' : it.email?.split('@')[0] || 'User')
      );
    }
    if (resKey === 'appointments') {
      const p = it.patient?.fullName || 'Patient';
      const d = it.clinician?.fullName || 'Doctor';
      return `${p} → ${d}`;
    }
    return it.fullName || it.name || it.title || it.testName || it.fileName || it.bookingReference || it.email || 'Record';
  };

  const renderSubtitle = (it: any) => {
    if (resKey === 'users') return it.email || '';
    if (resKey === 'appointments') {
      return `${formatDate(it.scheduledAt)} · ${formatPKR(it.consultationFee)} · ${it.reason || 'Consultation'}`;
    }
    if (resKey === 'clinicians') {
      return `${it.specialty || 'Specialist'} · ${it.facilityName || it.city || 'Pakistan'}`;
    }
    if (resKey === 'facilities') {
      return `${it.city || 'Karachi'} · ${formatEnum(it.type || 'hospital')}`;
    }
    return it.specialty || it.organization || it.city || it.insightText || it.message || it.reason || it.email || '';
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
              resKey === 'facilities' ? (
                <TouchableOpacity onPress={() => setFacModal(true)} style={[styles.addBtn, SHADOW.floating]}>
                  <Ionicons name="add" size={18} color="#FFFFFF" />
                  <Text style={styles.addBtnTxt}>Facility</Text>
                </TouchableOpacity>
              ) : undefined
            }
          />

          {/* Compact Wrapped Resource Selector (Zero Mid-Word Clipping!) */}
          <View style={styles.catGrid}>
            {RESOURCES.map(([k, lbl]) => {
              const active = resKey === k;
              return (
                <TouchableOpacity
                  key={k}
                  onPress={() => setResKey(k)}
                  style={[styles.pill, active && styles.pillActive]}
                >
                  <Text style={[styles.pillTxt, active && styles.pillTxtActive]}>{lbl}</Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <SearchBar
            value={query}
            onChangeText={setQuery}
            placeholder={`Search ${RESOURCES.find(([k]) => k === resKey)?.[1] || 'records'}...`}
          />

          {feedback ? <BannerAlert tone={feedback.tone} message={feedback.text} /> : null}

          {loading ? (
            <ActivityIndicator size="large" color={COLORS.primary} style={{ marginTop: 32 }} />
          ) : filteredItems.length === 0 ? (
            <SurfaceCard><EmptyView icon="layers-outline" title="No matching records" /></SurfaceCard>
          ) : (
            filteredItems.slice(0, 30).map((it, idx) => {
              const isSelfAdmin = resKey === 'users' && currentUser?.email && it.email === currentUser.email;
              const badgeVal = String(it.role || it.status || it.type || (it.isActive === false ? 'inactive' : 'active'));
              return (
                <SurfaceCard key={it.id || idx} style={{ padding: 14 }}>
                  <View style={styles.rowBetween}>
                    <Text style={styles.title} numberOfLines={1}>{renderPrimaryTitle(it)}</Text>
                    <StatusPill
                      label={badgeVal}
                      tone={it.isActive === false ? 'rose' : statusTone(badgeVal)}
                    />
                  </View>
                  <Text style={styles.meta} numberOfLines={2}>{renderSubtitle(it)}</Text>

                  {resKey === 'users' && (
                    isSelfAdmin ? (
                      <View style={styles.selfTag}>
                        <Ionicons name="shield-checkmark" size={13} color={COLORS.primary} />
                        <Text style={styles.selfTagTxt}>Current Active Admin Session</Text>
                      </View>
                    ) : (
                      <ActionButton
                        title={it.isActive ? 'Deactivate User' : 'Activate User'}
                        variant={it.isActive ? 'danger' : 'tonal'}
                        size="sm"
                        onPress={() => toggleUser(it)}
                        style={{ marginTop: 10 }}
                      />
                    )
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
                        setFeedback({ tone: 'emerald', text: 'Inquiry marked as resolved.' });
                        load(resKey);
                      }}
                      style={{ marginTop: 10 }}
                    />
                  )}
                </SurfaceCard>
              );
            })
          )}
        </ScreenContainer>
      </ScrollView>

      <Modal visible={facModal} transparent animationType="slide" onRequestClose={() => setFacModal(false)}>
        <View style={styles.backdrop}>
          <View style={styles.sheet}>
            <SheetHandle />
            <Text style={styles.sheetTitle}>Add Healthcare Facility</Text>
            <FilledInput label="Facility Name" value={facName} onChangeText={setFacName} placeholder="e.g. Patel Hospital" />
            <FilledInput label="City" value={facCity} onChangeText={setFacCity} placeholder="Karachi, Lahore, Islamabad" />
            <Text style={styles.lbl}>Facility Type</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
              {['hospital', 'lab', 'clinic', 'pharmacy'].map((t) => (
                <TouchableOpacity key={t} onPress={() => setFacType(t)} style={[styles.pill, facType === t && styles.pillActive]}>
                  <Text style={[styles.pillTxt, facType === t && styles.pillTxtActive]}>{formatEnum(t)}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <ActionButton title="Cancel" variant="outline" size="md" onPress={() => setFacModal(false)} style={{ flex: 1 }} />
              <ActionButton title="Create Facility" size="md" onPress={createFacility} loading={savingFac} style={{ flex: 1 }} />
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
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: COLORS.primary,
  },
  addBtnTxt: { color: '#FFFFFF', fontSize: 12.5, fontWeight: '800' },
  catGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 7, marginBottom: 12 },
  pill: {
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 10,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  pillActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  pillTxt: { fontSize: 12, fontWeight: '700', color: COLORS.inkSecondary },
  pillTxtActive: { color: '#FFFFFF' },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  title: { fontSize: 14.5, fontWeight: '800', color: COLORS.ink, flex: 1 },
  meta: { fontSize: 12, color: COLORS.muted, marginTop: 4 },
  selfTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 9,
    backgroundColor: COLORS.primarySoft,
    alignSelf: 'flex-start',
  },
  selfTagTxt: { fontSize: 11.5, fontWeight: '700', color: COLORS.primary },
  lbl: { fontSize: 12, fontWeight: '700', color: COLORS.inkSecondary, marginBottom: 8 },
  backdrop: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.5)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: COLORS.surface, borderTopLeftRadius: 26, borderTopRightRadius: 26, padding: 20 },
  sheetTitle: { fontSize: 19, fontWeight: '800', color: COLORS.ink, marginBottom: 14 },
});
