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
  SectionGroup,
  SectionListRow,
  SheetHandle,
  StatusPill,
  SubScreenHeader,
} from '../components/UI';
import { formatDate, formatEnum, formatPKR, statusTone } from '../utils/format';

interface ResourceDef {
  key: string;
  label: string;
  subtitle: string;
  icon: keyof typeof Ionicons.glyphMap;
  bg: string;
  fg: string;
}

const PEOPLE_NETWORK: ResourceDef[] = [
  { key: 'users', label: 'Users', subtitle: 'Patients, doctors & admins', icon: 'people-outline', bg: COLORS.primarySoft, fg: COLORS.primary },
  { key: 'clinicians', label: 'Verified Doctors', subtitle: 'Specialists & consultation fees', icon: 'medkit-outline', bg: COLORS.skyBg, fg: COLORS.sky },
  { key: 'facilities', label: 'Hospitals & Labs', subtitle: 'Partner facilities across Pakistan', icon: 'business-outline', bg: COLORS.indigoBg, fg: COLORS.indigo },
  { key: 'appointments', label: 'Appointments', subtitle: 'All scheduled & completed visits', icon: 'calendar-outline', bg: COLORS.amberBg, fg: COLORS.amber },
  { key: 'contact-messages', label: 'Contact Inquiries', subtitle: 'Support & partnership messages', icon: 'mail-outline', bg: COLORS.emeraldBg, fg: COLORS.emerald },
];

const CLINICAL_AI: ResourceDef[] = [
  { key: 'medical-records', label: 'Medical Records', subtitle: 'Patient clinical history entries', icon: 'document-text-outline', bg: COLORS.primarySoft, fg: COLORS.primary },
  { key: 'lab-results', label: 'Lab Results', subtitle: 'Diagnostic biomarkers & flags', icon: 'flask-outline', bg: COLORS.skyBg, fg: COLORS.sky },
  { key: 'documents', label: 'OCR Documents', subtitle: 'Scanned lab PDFs & prescriptions', icon: 'scan-outline', bg: COLORS.amberBg, fg: COLORS.amber },
  { key: 'insights', label: 'AI Insights', subtitle: 'Automated patient trend alerts', icon: 'sparkles-outline', bg: COLORS.indigoBg, fg: COLORS.indigo },
  { key: 'chat-sessions', label: 'AI Chat Sessions', subtitle: 'Bilingual assistant conversations', icon: 'chatbubbles-outline', bg: COLORS.emeraldBg, fg: COLORS.emerald },
];

const ALL_RESOURCES = [...PEOPLE_NETWORK, ...CLINICAL_AI];

export default function AdminExplorerScreen() {
  const { user: currentUser } = useAuth();
  const [resKey, setResKey] = useState<string | null>(null);
  const [items, setItems] = useState<any[]>([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [feedback, setFeedback] = useState<{ tone: 'emerald' | 'rose'; text: string } | null>(null);

  const [facModal, setFacModal] = useState(false);
  const [facName, setFacName] = useState('');
  const [facCity, setFacCity] = useState('');
  const [facType, setFacType] = useState('hospital');
  const [savingFac, setSavingFac] = useState(false);

  const load = useCallback(async (key: string) => {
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
  }, []);

  useEffect(() => {
    if (resKey) {
      setQuery('');
      setFeedback(null);
      load(resKey);
    }
  }, [resKey, load]);

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    // Sort real records ahead of synthetic E2E test rows
    const ordered = [...items].sort((a, b) => {
      const aTest = JSON.stringify(a).toLowerCase().includes('e2e') ? 1 : 0;
      const bTest = JSON.stringify(b).toLowerCase().includes('e2e') ? 1 : 0;
      return aTest - bTest;
    });
    if (!q) return ordered;
    return ordered.filter((it) => JSON.stringify(it).toLowerCase().includes(q));
  }, [items, query]);

  const toggleUser = async (u: any) => {
    if (!resKey) return;
    try {
      await adminApi.setUserStatus(u.id, !u.isActive);
      setFeedback({ tone: 'emerald', text: `User ${u.isActive ? 'deactivated' : 'activated'}.` });
      load(resKey);
    } catch {
      setFeedback({ tone: 'rose', text: 'Unable to update user status.' });
    }
  };

  const toggleFacility = async (f: any) => {
    if (!resKey) return;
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
      setFeedback({ tone: 'emerald', text: 'New healthcare facility added.' });
      if (resKey === 'facilities') load('facilities');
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
      return `${it.patient?.fullName || 'Patient'} → ${it.clinician?.fullName || 'Doctor'}`;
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

  const activeDef = ALL_RESOURCES.find((r) => r.key === resKey);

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
              if (resKey) {
                setRefreshing(true);
                load(resKey);
              }
            }}
          />
        }
      >
        <ScreenContainer>
          {resKey === null ? (
            <>
              <MobileHeader
                eyebrow="Platform Directory"
                title="Resource Explorer"
                subtitle="Browse & govern users, doctors, facilities & clinical data"
              />

              <SectionGroup title="People & Network">
                {PEOPLE_NETWORK.map((r, idx) => (
                  <SectionListRow
                    key={r.key}
                    isFirst={idx === 0}
                    icon={r.icon}
                    iconBg={r.bg}
                    iconColor={r.fg}
                    title={r.label}
                    subtitle={r.subtitle}
                    onPress={() => setResKey(r.key)}
                  />
                ))}
              </SectionGroup>

              <SectionGroup title="Clinical & AI Data">
                {CLINICAL_AI.map((r, idx) => (
                  <SectionListRow
                    key={r.key}
                    isFirst={idx === 0}
                    icon={r.icon}
                    iconBg={r.bg}
                    iconColor={r.fg}
                    title={r.label}
                    subtitle={r.subtitle}
                    onPress={() => setResKey(r.key)}
                  />
                ))}
              </SectionGroup>
            </>
          ) : (
            <>
              <SubScreenHeader
                backLabel="Directory"
                title={activeDef?.label || 'Records'}
                subtitle={`${filteredItems.length} records`}
                onBack={() => setResKey(null)}
                right={
                  resKey === 'facilities' ? (
                    <ActionButton title="+ Facility" size="sm" onPress={() => setFacModal(true)} />
                  ) : undefined
                }
              />

              <SearchBar value={query} onChangeText={setQuery} placeholder={`Search ${activeDef?.label || 'records'}...`} />

              {feedback ? <BannerAlert tone={feedback.tone} message={feedback.text} /> : null}

              {loading ? (
                <ActivityIndicator size="large" color={COLORS.primary} style={{ marginTop: 32 }} />
              ) : (
                <View style={[styles.insetCard, SHADOW.soft]}>
                  {filteredItems.length === 0 ? (
                    <EmptyView icon="layers-outline" title="No matching records" />
                  ) : (
                    filteredItems.slice(0, 30).map((it, idx) => {
                      const isSelfAdmin = resKey === 'users' && currentUser?.email && it.email === currentUser.email;
                      const badgeVal = String(it.role || it.status || it.type || (it.isActive === false ? 'inactive' : 'active'));
                      return (
                        <View key={it.id || idx} style={[styles.insetRow, idx > 0 && styles.insetBorder]}>
                          <View style={styles.rowBetween}>
                            <View style={{ flex: 1, paddingRight: 8 }}>
                              <Text style={styles.title} numberOfLines={1}>{renderPrimaryTitle(it)}</Text>
                              <Text style={styles.meta} numberOfLines={2}>{renderSubtitle(it)}</Text>
                            </View>
                            <View style={{ alignItems: 'flex-end', gap: 6 }}>
                              <StatusPill label={badgeVal} tone={it.isActive === false ? 'rose' : statusTone(badgeVal)} />
                              {resKey === 'users' && (
                                isSelfAdmin ? (
                                  <Text style={styles.selfTxt}>Active Session</Text>
                                ) : (
                                  <TouchableOpacity onPress={() => toggleUser(it)}>
                                    <Text style={[styles.inlineAction, { color: it.isActive ? COLORS.rose : COLORS.primary }]}>
                                      {it.isActive ? 'Deactivate' : 'Activate'}
                                    </Text>
                                  </TouchableOpacity>
                                )
                              )}
                              {resKey === 'facilities' && (
                                <TouchableOpacity onPress={() => toggleFacility(it)}>
                                  <Text style={[styles.inlineAction, { color: it.isActive ? COLORS.rose : COLORS.primary }]}>
                                    {it.isActive ? 'Disable' : 'Enable'}
                                  </Text>
                                </TouchableOpacity>
                              )}
                              {resKey === 'contact-messages' && it.status !== 'resolved' && (
                                <TouchableOpacity
                                  onPress={async () => {
                                    await adminApi.updateContactStatus(it.id, 'resolved');
                                    setFeedback({ tone: 'emerald', text: 'Inquiry marked as resolved.' });
                                    load(resKey);
                                  }}
                                >
                                  <Text style={[styles.inlineAction, { color: COLORS.primary }]}>Resolve</Text>
                                </TouchableOpacity>
                              )}
                            </View>
                          </View>
                        </View>
                      );
                    })
                  )}
                </View>
              )}
            </>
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
  scroll: { paddingBottom: 32 },
  insetCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
  },
  insetRow: { padding: 14 },
  insetBorder: { borderTopWidth: 1, borderTopColor: COLORS.divider },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  title: { fontSize: 14.5, fontWeight: '800', color: COLORS.ink },
  meta: { fontSize: 12, color: COLORS.muted, marginTop: 3 },
  inlineAction: { fontSize: 12, fontWeight: '700' },
  selfTxt: { fontSize: 11, fontWeight: '700', color: COLORS.primary },
  lbl: { fontSize: 12, fontWeight: '700', color: COLORS.inkSecondary, marginBottom: 8 },
  pill: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  pillActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  pillTxt: { fontSize: 12, fontWeight: '700', color: COLORS.inkSecondary },
  pillTxtActive: { color: '#FFFFFF' },
  backdrop: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.5)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: COLORS.surface, borderTopLeftRadius: 26, borderTopRightRadius: 26, padding: 20 },
  sheetTitle: { fontSize: 19, fontWeight: '800', color: COLORS.ink, marginBottom: 14 },
});
