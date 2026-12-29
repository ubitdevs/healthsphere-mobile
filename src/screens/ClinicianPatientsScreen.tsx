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
  AvatarMedallion,
  Badge,
  Card,
  EmptyState,
  InlineAlert,
  InputField,
  PageHero,
  PrimaryButton,
  ScreenContainer,
  SectionHeader,
  TopBar,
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
          <TopBar roleLabel="Patients" />

          <PageHero
            title="Assigned & Consented Patients"
            subtitle="Tap any patient to inspect allergies, 12-month labs, and private doctor-only clinical notes."
          />

          {loading ? (
            <ActivityIndicator size="large" color={COLORS.primary} style={{ marginTop: 32 }} />
          ) : patients.length === 0 ? (
            <Card>
              <EmptyState title="No assigned patients yet" icon="people-outline" />
            </Card>
          ) : (
            patients.map((p) => (
              <TouchableOpacity key={p.id} activeOpacity={0.8} onPress={() => openPatient(p)}>
                <Card>
                  <View style={styles.rowBetween}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
                      <AvatarMedallion name={p.fullName || 'Patient'} size={40} tone="teal" />
                      <View style={{ flex: 1 }}>
                        <Text style={styles.name}>{p.fullName}</Text>
                        <Text style={styles.meta}>
                          {p.city || 'Pakistan'} · {(p.chronicConditions || []).join(', ') || 'No chronic conditions'}
                        </Text>
                      </View>
                    </View>
                    <Badge label={p.bloodType || p.gender || 'Patient'} tone="teal" />
                  </View>
                  {p.allergies?.length > 0 && (
                    <View style={{ marginTop: 10 }}>
                      <InlineAlert tone="red" message={`Allergies: ${p.allergies.join(', ')}`} />
                    </View>
                  )}
                </Card>
              </TouchableOpacity>
            ))
          )}
        </ScreenContainer>
      </ScrollView>

      <Modal visible={!!selected} animationType="slide" onRequestClose={() => setSelected(null)}>
        <SafeAreaView style={styles.safe}>
          <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
            <ScreenContainer>
              <PageHero
                title={selected?.fullName || 'Patient Profile'}
                subtitle={`${selected?.city || 'Pakistan'} · Blood ${selected?.bloodType || '--'} · ${(selected?.chronicConditions || []).join(', ')}`}
                right={<PrimaryButton title="Close" variant="secondary" size="sm" onPress={() => setSelected(null)} />}
              />

              <Card>
                <Text style={styles.cardHeading}>Add Private Clinical Note</Text>
                <InputField
                  value={noteText}
                  onChangeText={setNoteText}
                  placeholder="Enter private doctor-only clinical observation..."
                  multiline
                  style={{ minHeight: 76, textAlignVertical: 'top' }}
                />
                <PrimaryButton title="Save Private Note" size="sm" onPress={addNote} loading={savingNote} />
              </Card>

              <SectionHeader title={`Private Clinical Notes (${notes.length})`} />
              {notes.length === 0 ? (
                <Card><EmptyState title="No private notes yet" icon="document-text-outline" /></Card>
              ) : (
                notes.map((n) => (
                  <Card key={n.id}>
                    <Text style={styles.body}>{n.noteText}</Text>
                    <Text style={styles.meta}>{new Date(n.createdAt).toLocaleString()}</Text>
                  </Card>
                ))
              )}

              <SectionHeader title={`Recent Lab Results (${labs.length})`} />
              {labs.slice(0, 8).map((l) => (
                <Card key={l.id}>
                  <View style={styles.rowBetween}>
                    <Text style={styles.name}>{l.testName}</Text>
                    <Badge label={l.isAbnormal ? 'Abnormal' : 'Normal'} tone={l.isAbnormal ? 'red' : 'green'} />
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
  scroll: { paddingBottom: 24 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  name: { fontSize: 14.5, fontWeight: '700', color: COLORS.ink },
  meta: { fontSize: 12, color: COLORS.muted, marginTop: 2 },
  cardHeading: { fontSize: 14.5, fontWeight: '700', color: COLORS.ink, marginBottom: 8 },
  body: { fontSize: 13.5, color: COLORS.inkSecondary, lineHeight: 19 },
});
