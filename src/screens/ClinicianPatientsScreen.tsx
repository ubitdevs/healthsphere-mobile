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
import { useAuth } from '../contexts/AuthContext';
import { cliniciansApi, patientsApi } from '../api/endpoints';
import { COLORS } from '../theme/theme';
import { Badge, Card, EmptyState, PrimaryButton, ScreenContainer } from '../components/UI';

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
        refreshControl={
          <RefreshControl refreshing={refreshing} tintColor={COLORS.primary} onRefresh={() => { setRefreshing(true); load(); }} />
        }
      >
        <ScreenContainer>
          <Text style={styles.title}>Assigned &amp; Consented Patients</Text>
          <Text style={styles.sub}>Tap any patient to inspect allergies, lab trends, and private clinical notes.</Text>

          {loading ? (
            <ActivityIndicator size="large" color={COLORS.primary} style={{ marginTop: 32 }} />
          ) : patients.length === 0 ? (
            <Card><EmptyState title="No assigned patients yet" /></Card>
          ) : (
            patients.map((p) => (
              <TouchableOpacity key={p.id} activeOpacity={0.85} onPress={() => openPatient(p)}>
                <Card>
                  <View style={styles.rowBetween}>
                    <Text style={styles.name}>{p.fullName}</Text>
                    <Badge label={p.bloodType || p.gender || 'Patient'} tone="teal" />
                  </View>
                  <Text style={styles.meta}>
                    {p.city || 'Pakistan'} • Conditions: {(p.chronicConditions || []).join(', ') || 'None'}
                  </Text>
                  {p.allergies?.length > 0 && (
                    <Text style={styles.allergy}>Allergies: {p.allergies.join(', ')}</Text>
                  )}
                </Card>
              </TouchableOpacity>
            ))
          )}
        </ScreenContainer>
      </ScrollView>

      <Modal visible={!!selected} animationType="slide" onRequestClose={() => setSelected(null)}>
        <SafeAreaView style={styles.safe}>
          <ScrollView contentContainerStyle={styles.scroll}>
            <ScreenContainer>
              <View style={styles.rowBetween}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.title}>{selected?.fullName}</Text>
                  <Text style={styles.sub}>
                    {selected?.city} • Blood {selected?.bloodType || '--'} • {(selected?.chronicConditions || []).join(', ')}
                  </Text>
                </View>
                <PrimaryButton title="Close" variant="secondary" onPress={() => setSelected(null)} />
              </View>

              <Card>
                <Text style={styles.secTitle}>Add Private Clinical Note</Text>
                <TextInput
                  value={noteText}
                  onChangeText={setNoteText}
                  placeholder="Enter private doctor-only clinical observation..."
                  multiline
                  style={styles.textarea}
                />
                <PrimaryButton title="Save Private Note" onPress={addNote} loading={savingNote} style={{ marginTop: 10 }} />
              </Card>

              <Text style={styles.secTitle}>Clinical Notes ({notes.length})</Text>
              {notes.length === 0 ? (
                <Card><EmptyState title="No private notes yet" /></Card>
              ) : (
                notes.map((n) => (
                  <Card key={n.id}>
                    <Text style={styles.body}>{n.noteText}</Text>
                    <Text style={styles.meta}>{new Date(n.createdAt).toLocaleString()}</Text>
                  </Card>
                ))
              )}

              <Text style={styles.secTitle}>Recent Lab Results ({labs.length})</Text>
              {labs.slice(0, 8).map((l) => (
                <Card key={l.id}>
                  <View style={styles.rowBetween}>
                    <Text style={styles.name}>{l.testName}</Text>
                    <Badge label={l.isAbnormal ? 'ABNORMAL' : 'NORMAL'} tone={l.isAbnormal ? 'red' : 'green'} />
                  </View>
                  <Text style={styles.meta}>{l.value} {l.unit} (Ref: {l.referenceRange})</Text>
                </Card>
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
  scroll: { paddingVertical: 14, paddingBottom: 32 },
  title: { fontSize: 21, fontWeight: '900', color: COLORS.ink },
  sub: { fontSize: 12.5, color: COLORS.muted, marginTop: 3, marginBottom: 12 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  name: { fontSize: 15, fontWeight: '800', color: COLORS.ink, flex: 1 },
  meta: { fontSize: 12, color: COLORS.muted, marginTop: 4 },
  allergy: { fontSize: 12, color: COLORS.danger, fontWeight: '700', marginTop: 4 },
  secTitle: { fontSize: 15, fontWeight: '800', color: COLORS.ink, marginTop: 12, marginBottom: 8 },
  body: { fontSize: 13.5, color: COLORS.ink, lineHeight: 19 },
  textarea: { borderWidth: 1, borderColor: COLORS.border, borderRadius: 12, padding: 12, minHeight: 80, textAlignVertical: 'top', marginTop: 8, backgroundColor: COLORS.surfaceAlt, color: COLORS.ink },
});
