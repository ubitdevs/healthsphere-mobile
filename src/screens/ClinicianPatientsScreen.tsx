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
  SectionTitle,
  StatusPill,
  SurfaceCard,
} from '../components/UI';

export default function ClinicianPatientsScreen() {
  const { user } = useAuth();
  const clinId = user?.clinician?.id;
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [patients, setPatients] = useState<any[]>([]);
  const [selected, setSelected] = useState<any | null>(null);
  const [notes, setNotes] = useState<any[]>([]);
  const [labs, setLabs] = useState<any[]>([]);
  const [noteText, setNoteText] = useState('');
  const [savingNote, setSavingNote] = useState(false);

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

  const openPatient = async (p: any) => {
    setSelected(p);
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
    try {
      await cliniciansApi.addNote(selected.id, noteText.trim());
      setNoteText('');
      const nRes = await cliniciansApi.notes(selected.id);
      setNotes(Array.isArray(nRes.data) ? nRes.data : nRes.data?.data || []);
      Alert.alert('Saved', 'Private clinical note recorded.');
    } catch {
      Alert.alert('Error', 'Could not save clinical note.');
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
            title="My Patients"
            subtitle="Tap a patient to review labs, allergies & private notes"
          />

          {loading ? (
            <ActivityIndicator size="large" color={COLORS.primary} style={{ marginTop: 32 }} />
          ) : patients.length === 0 ? (
            <SurfaceCard><EmptyView icon="people-outline" title="No assigned patients yet" /></SurfaceCard>
          ) : (
            patients.map((p) => (
              <TouchableOpacity key={p.id} activeOpacity={0.82} onPress={() => openPatient(p)}>
                <SurfaceCard>
                  <View style={styles.rowBetween}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 }}>
                      <AvatarCircle name={p.fullName || 'Patient'} size={44} tone="teal" />
                      <View style={{ flex: 1 }}>
                        <Text style={styles.name}>{p.fullName}</Text>
                        <Text style={styles.meta}>
                          {p.city || 'Pakistan'} · {(p.chronicConditions || []).join(', ') || 'No conditions'}
                        </Text>
                      </View>
                    </View>
                    <StatusPill label={p.bloodType || p.gender || 'Patient'} tone="teal" />
                  </View>
                  {p.allergies?.length > 0 && (
                    <View style={{ marginTop: 10 }}>
                      <BannerAlert tone="rose" message={`Allergies: ${p.allergies.join(', ')}`} />
                    </View>
                  )}
                </SurfaceCard>
              </TouchableOpacity>
            ))
          )}
        </ScreenContainer>
      </ScrollView>

      <Modal visible={!!selected} animationType="slide" onRequestClose={() => setSelected(null)}>
        <SafeAreaView style={styles.safe}>
          <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
            <ScreenContainer>
              <MobileHeader
                eyebrow="Patient Record"
                title={selected?.fullName || 'Patient'}
                subtitle={`${selected?.city || 'Pakistan'} · Blood ${selected?.bloodType || '--'}`}
                right={<ActionButton title="Close" variant="tonal" size="sm" onPress={() => setSelected(null)} />}
              />

              <SurfaceCard>
                <Text style={styles.secHeading}>Private Doctor Note</Text>
                <FilledInput
                  value={noteText}
                  onChangeText={setNoteText}
                  placeholder="Write private clinical observation..."
                  multiline
                  style={{ minHeight: 76, textAlignVertical: 'top' }}
                />
                <ActionButton title="Save Private Note" size="md" onPress={addNote} loading={savingNote} />
              </SurfaceCard>

              <SectionTitle title={`Private Notes (${notes.length})`} />
              {notes.length === 0 ? (
                <SurfaceCard><EmptyView icon="document-text-outline" title="No private notes yet" /></SurfaceCard>
              ) : (
                notes.map((n) => (
                  <SurfaceCard key={n.id}>
                    <Text style={styles.body}>{n.noteText}</Text>
                    <Text style={styles.meta}>{new Date(n.createdAt).toLocaleString()}</Text>
                  </SurfaceCard>
                ))
              )}

              <SectionTitle title={`Recent Labs (${labs.length})`} />
              {labs.slice(0, 8).map((l) => (
                <SurfaceCard key={l.id}>
                  <View style={styles.rowBetween}>
                    <Text style={styles.name}>{l.testName}</Text>
                    <StatusPill label={l.isAbnormal ? 'Flagged' : 'Normal'} tone={l.isAbnormal ? 'rose' : 'emerald'} />
                  </View>
                  <Text style={styles.meta}>{l.value} {l.unit} (Ref: {l.referenceRange})</Text>
                </SurfaceCard>
              ))}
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
  name: { fontSize: 15.5, fontWeight: '700', color: COLORS.ink },
  meta: { fontSize: 12.5, color: COLORS.muted, marginTop: 3 },
  secHeading: { fontSize: 15, fontWeight: '800', color: COLORS.ink, marginBottom: 10 },
  body: { fontSize: 14, color: COLORS.inkSecondary, lineHeight: 20 },
});
