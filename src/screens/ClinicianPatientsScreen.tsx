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
import { useAuth } from '../contexts/AuthContext';
import { cliniciansApi, patientsApi } from '../api/endpoints';
import { COLORS } from '../theme/theme';
import {
  ActionButton,
  AvatarCircle,
  BannerAlert,
  EmptyView,
  FilledInput,
  MobileHeader,
  ScreenContainer,
  SearchBar,
  SectionTitle,
  StatusPill,
  SurfaceCard,
} from '../components/UI';
import { formatDate, formatDateTime, formatNumber } from '../utils/format';

export default function ClinicianPatientsScreen() {
  const { user } = useAuth();
  const clinId = user?.clinician?.id;
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [patients, setPatients] = useState<any[]>([]);
  const [query, setQuery] = useState('');

  const [selected, setSelected] = useState<any | null>(null);
  const [notes, setNotes] = useState<any[]>([]);
  const [labs, setLabs] = useState<any[]>([]);
  const [noteText, setNoteText] = useState('');
  const [savingNote, setSavingNote] = useState(false);
  const [noteFeedback, setNoteFeedback] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!clinId) return;
    try {
      const res = await cliniciansApi.patients(clinId);
      setPatients(Array.isArray(res.data) ? res.data : res.data?.data || []);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [clinId]);

  useEffect(() => {
    load();
  }, [load]);

  const filteredPatients = useMemo(() => {
    const q = query.trim().toLowerCase();
    // Sort real clinical profiles ahead of synthetic test rows
    const ordered = [...patients].sort((a, b) => {
      const aTest = String(a.fullName || '').toLowerCase().includes('e2e test') ? 1 : 0;
      const bTest = String(b.fullName || '').toLowerCase().includes('e2e test') ? 1 : 0;
      return aTest - bTest;
    });
    if (!q) return ordered;
    return ordered.filter((p) => {
      const hay = `${p.fullName || ''} ${p.city || ''} ${(p.chronicConditions || []).join(' ')} ${p.bloodType || ''}`.toLowerCase();
      return hay.includes(q);
    });
  }, [patients, query]);

  const openPatient = async (p: any) => {
    setSelected(p);
    setNoteFeedback(null);
    setNotes([]);
    setLabs([]);
    const [nRes, lRes] = await Promise.all([
      cliniciansApi.notes(p.id).catch(() => ({ data: [] })),
      patientsApi.labs(p.id).catch(() => ({ data: [] })),
    ]);
    setNotes(Array.isArray(nRes.data) ? nRes.data : nRes.data?.data || []);
    setLabs(Array.isArray(lRes.data) ? lRes.data : lRes.data?.data || []);
  };

  const addNote = async () => {
    if (!selected || !noteText.trim()) return;
    setSavingNote(true);
    setNoteFeedback(null);
    try {
      await cliniciansApi.addNote(selected.id, noteText.trim());
      setNoteText('');
      const nRes = await cliniciansApi.notes(selected.id);
      setNotes(Array.isArray(nRes.data) ? nRes.data : nRes.data?.data || []);
      setNoteFeedback('Private clinical note saved.');
    } catch {
      setNoteFeedback('Could not save note right now.');
    } finally {
      setSavingNote(false);
    }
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
            eyebrow="Consented Roster"
            title={`My Patients (${filteredPatients.length})`}
            subtitle="Tap a patient to review allergies, dated labs & private notes"
          />

          <SearchBar
            value={query}
            onChangeText={setQuery}
            placeholder="Search by patient name, city, or condition..."
          />

          {loading ? (
            <ActivityIndicator size="large" color={COLORS.primary} style={{ marginTop: 32 }} />
          ) : filteredPatients.length === 0 ? (
            <SurfaceCard><EmptyView icon="people-outline" title="No matching patients" /></SurfaceCard>
          ) : (
            filteredPatients.map((p) => (
              <TouchableOpacity key={p.id} activeOpacity={0.82} onPress={() => openPatient(p)}>
                <SurfaceCard style={{ padding: 14 }}>
                  <View style={styles.rowBetween}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 11, flex: 1 }}>
                      <AvatarCircle name={p.fullName || 'Patient'} size={44} tone="teal" />
                      <View style={{ flex: 1 }}>
                        <Text style={styles.name} numberOfLines={1}>{p.fullName}</Text>
                        <Text style={styles.meta} numberOfLines={1}>
                          {p.city || 'Pakistan'} · {(p.chronicConditions || []).join(', ') || 'No chronic conditions'}
                        </Text>
                      </View>
                    </View>
                    {p.bloodType ? (
                      <StatusPill label={`Blood ${p.bloodType}`} tone="teal" raw />
                    ) : (
                      <StatusPill label={p.gender || 'Patient'} tone="slate" />
                    )}
                  </View>
                  {p.allergies?.length > 0 && (
                    <View style={styles.allergyStrip}>
                      <Ionicons name="warning" size={13} color={COLORS.rose} />
                      <Text style={styles.allergyTxt} numberOfLines={1}>
                        Allergies: {p.allergies.join(', ')}
                      </Text>
                    </View>
                  )}
                </SurfaceCard>
              </TouchableOpacity>
            ))
          )}
        </ScreenContainer>
      </ScrollView>

      {/* Complete Patient Chart Modal (with Allergies, Conditions & Dated Labs!) */}
      <Modal visible={!!selected} animationType="slide" onRequestClose={() => setSelected(null)}>
        <SafeAreaView style={styles.safe}>
          <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
            <ScreenContainer>
              <MobileHeader
                eyebrow="Patient Chart"
                title={selected?.fullName || 'Patient'}
                subtitle={`${selected?.city || 'Pakistan'} · ${selected?.bloodType ? `Blood ${selected.bloodType}` : selected?.gender || 'Consented Record'}`}
                right={<ActionButton title="Close" variant="tonal" size="sm" onPress={() => setSelected(null)} />}
              />

              {selected?.allergies?.length > 0 && (
                <BannerAlert
                  tone="rose"
                  title="Clinical Allergy Warning"
                  message={`Documented allergies: ${selected.allergies.join(', ')}`}
                />
              )}

              {selected?.chronicConditions?.length > 0 && (
                <SurfaceCard style={{ padding: 14 }}>
                  <Text style={styles.condLbl}>CHRONIC CONDITIONS</Text>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 6 }}>
                    {selected.chronicConditions.map((c: string) => (
                      <StatusPill key={c} label={c} tone="amber" raw />
                    ))}
                  </View>
                </SurfaceCard>
              )}

              <SurfaceCard>
                <Text style={styles.secHeading}>Add Private Clinical Note</Text>
                {noteFeedback ? <BannerAlert tone="emerald" message={noteFeedback} /> : null}
                <FilledInput
                  value={noteText}
                  onChangeText={setNoteText}
                  placeholder="Write private clinical observation (doctor-only)..."
                  multiline
                  style={{ minHeight: 72, textAlignVertical: 'top' }}
                />
                <ActionButton title="Save Private Note" icon="checkmark-circle-outline" size="md" onPress={addNote} loading={savingNote} />
              </SurfaceCard>

              <SectionTitle title={`Private Notes (${notes.length})`} />
              {notes.length === 0 ? (
                <SurfaceCard><EmptyView icon="document-text-outline" title="No private notes yet" /></SurfaceCard>
              ) : (
                notes.map((n) => (
                  <SurfaceCard key={n.id} style={{ padding: 14 }}>
                    <Text style={styles.body}>{n.noteText}</Text>
                    <Text style={styles.meta}>{formatDateTime(n.createdAt)}</Text>
                  </SurfaceCard>
                ))
              )}

              <SectionTitle title={`Recent Labs (${labs.length})`} />
              {labs.length === 0 ? (
                <SurfaceCard><EmptyView icon="flask-outline" title="No lab results on file" /></SurfaceCard>
              ) : (
                labs.slice(0, 12).map((l) => (
                  <SurfaceCard key={l.id} style={{ padding: 14 }}>
                    <View style={styles.rowBetween}>
                      <View style={{ flex: 1, paddingRight: 8 }}>
                        <Text style={styles.name}>{l.testName}</Text>
                        <Text style={styles.meta}>
                          {formatDate(l.testDate || l.createdAt)} · Ref: {l.referenceRange || '--'}
                        </Text>
                      </View>
                      <View style={{ alignItems: 'flex-end', gap: 3 }}>
                        <Text style={[styles.labVal, l.isAbnormal && { color: COLORS.rose }]}>
                          {formatNumber(l.value, 2)} {l.unit}
                        </Text>
                        <StatusPill label={l.isAbnormal ? 'Flagged' : 'Normal'} tone={l.isAbnormal ? 'rose' : 'emerald'} />
                      </View>
                    </View>
                  </SurfaceCard>
                ))
              )}
            </ScreenContainer>
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  scroll: { paddingBottom: 28 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  name: { fontSize: 15, fontWeight: '800', color: COLORS.ink },
  meta: { fontSize: 12, color: COLORS.muted, marginTop: 3 },
  allergyStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 10,
    backgroundColor: COLORS.roseBg,
    borderWidth: 1,
    borderColor: COLORS.roseBorder,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  allergyTxt: { fontSize: 12, fontWeight: '700', color: COLORS.rose, flex: 1 },
  condLbl: { fontSize: 10.5, fontWeight: '800', color: COLORS.muted, letterSpacing: 0.8 },
  secHeading: { fontSize: 15, fontWeight: '800', color: COLORS.ink, marginBottom: 10 },
  body: { fontSize: 13.5, color: COLORS.inkSecondary, lineHeight: 20 },
  labVal: { fontSize: 14.5, fontWeight: '800', color: COLORS.primary },
});
