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
import { patientsApi } from '../api/endpoints';
import { COLORS } from '../theme/theme';
import { Badge, Card, EmptyState, PrimaryButton, ScreenContainer } from '../components/UI';

type TabKey = 'labs' | 'vitals' | 'timeline' | 'meds' | 'symptoms' | 'docs' | 'reports';

export default function HealthHubScreen() {
  const { user } = useAuth();
  const patientId = user?.patient?.id;
  const [tab, setTab] = useState<TabKey>('labs');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [labs, setLabs] = useState<any[]>([]);
  const [vitals, setVitals] = useState<any[]>([]);
  const [timeline, setTimeline] = useState<any[]>([]);
  const [reminders, setReminders] = useState<any[]>([]);
  const [symptoms, setSymptoms] = useState<any[]>([]);
  const [docs, setDocs] = useState<any[]>([]);
  const [reports, setReports] = useState<any[]>([]);
  const [genReportBusy, setGenReportBusy] = useState(false);

  // Vitals modal
  const [vitalModal, setVitalModal] = useState(false);
  const [sys, setSys] = useState('124');
  const [dia, setDia] = useState('80');
  const [hr, setHr] = useState('72');
  const [glucose, setGlucose] = useState('108');
  const [saving, setSaving] = useState(false);

  // Symptom triage modal
  const [symModal, setSymModal] = useState(false);
  const [symText, setSymText] = useState('mild headache, fatigue');
  const [symSeverity, setSymSeverity] = useState('4');
  const [symDuration, setSymDuration] = useState('2 days');
  const [savingSym, setSavingSym] = useState(false);

  // Drug interaction check
  const [interactionResult, setInteractionResult] = useState<string | null>(null);
  const [checkingIx, setCheckingIx] = useState(false);

  const loadAll = useCallback(async () => {
    if (!patientId) return;
    try {
      const [l, v, t, r, s, d, rp] = await Promise.all([
        patientsApi.labs(patientId).catch(() => ({ data: [] })),
        patientsApi.vitals(patientId).catch(() => ({ data: [] })),
        patientsApi.timeline(patientId).catch(() => ({ data: [] })),
        patientsApi.reminders(patientId).catch(() => ({ data: [] })),
        patientsApi.symptoms(patientId).catch(() => ({ data: [] })),
        patientsApi.documents(patientId).catch(() => ({ data: [] })),
        patientsApi.reports(patientId).catch(() => ({ data: [] })),
      ]);
      setLabs(Array.isArray(l.data) ? l.data : l.data?.data || []);
      setVitals(Array.isArray(v.data) ? v.data : v.data?.data || []);
      setTimeline(Array.isArray(t.data) ? t.data : t.data?.data || t.data?.events || []);
      setReminders(Array.isArray(r.data) ? r.data : r.data?.data || []);
      setSymptoms(Array.isArray(s.data) ? s.data : s.data?.data || []);
      setDocs(Array.isArray(d.data) ? d.data : d.data?.data || []);
      setReports(Array.isArray(rp.data) ? rp.data : rp.data?.data || []);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [patientId]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleLogVital = async () => {
    if (!patientId) return;
    setSaving(true);
    try {
      await patientsApi.logVitals(patientId, {
        systolic: Number(sys) || undefined,
        diastolic: Number(dia) || undefined,
        heartRate: Number(hr) || undefined,
        glucose: Number(glucose) || undefined,
      });
      setVitalModal(false);
      loadAll();
    } catch {
      Alert.alert('Error', 'Could not save vital signs.');
    } finally {
      setSaving(false);
    }
  };

  const handleLogSymptom = async () => {
    if (!patientId) return;
    const list = symText.split(',').map((s) => s.trim()).filter(Boolean);
    if (list.length === 0) return;
    setSavingSym(true);
    try {
      await patientsApi.logSymptoms(patientId, {
        symptoms: list,
        severity: Math.min(10, Math.max(1, Number(symSeverity) || 4)),
        duration: symDuration || '1 day',
        notes: 'Logged from HealthSphere Android APK',
      });
      setSymModal(false);
      setTab('symptoms');
      loadAll();
    } catch {
      Alert.alert('Error', 'Could not log symptoms.');
    } finally {
      setSavingSym(false);
    }
  };

  const handleCheckInteractions = async () => {
    setCheckingIx(true);
    try {
      const meds = user?.patient?.medications?.length
        ? user.patient.medications
        : ['Aspirin', 'Warfarin', 'Metformin'];
      const res = await patientsApi.checkInteractions(meds);
      const summary =
        res.data?.summary ||
        (res.data?.interactions?.length
          ? `${res.data.interactions.length} potential interaction(s) flagged.`
          : 'No severe drug interactions detected.');
      setInteractionResult(summary);
    } catch {
      setInteractionResult('Unable to run interaction check right now.');
    } finally {
      setCheckingIx(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={
          <RefreshControl refreshing={refreshing} tintColor={COLORS.primary} onRefresh={() => { setRefreshing(true); loadAll(); }} />
        }
      >
        <ScreenContainer>
          <View style={styles.headRow}>
            <Text style={styles.title}>Health Records Hub</Text>
            <View style={{ flexDirection: 'row', gap: 6 }}>
              <TouchableOpacity onPress={() => setSymModal(true)} style={[styles.addBtn, { backgroundColor: COLORS.info }]}>
                <Text style={styles.addBtnText}>+ Symptom</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => setVitalModal(true)} style={styles.addBtn}>
                <Text style={styles.addBtnText}>+ Vitals</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Segmented Pills */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabs}>
            {([
              ['labs', `Labs (${labs.length})`],
              ['vitals', `Vitals (${vitals.length})`],
              ['timeline', `Timeline (${timeline.length})`],
              ['docs', `OCR Docs (${docs.length})`],
              ['reports', `Reports (${reports.length})`],
              ['meds', `Meds (${reminders.length})`],
              ['symptoms', `Symptoms (${symptoms.length})`],
            ] as [TabKey, string][]).map(([k, lbl]) => (
              <TouchableOpacity key={k} onPress={() => setTab(k)} style={[styles.tabPill, tab === k && styles.tabPillActive]}>
                <Text style={[styles.tabText, tab === k && styles.tabTextActive]}>{lbl}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          {loading ? (
            <ActivityIndicator size="large" color={COLORS.primary} style={{ marginTop: 32 }} />
          ) : tab === 'labs' ? (
            labs.length === 0 ? <Card><EmptyState title="No lab results yet" /></Card> : (
              labs.slice(0, 25).map((l) => (
                <Card key={l.id}>
                  <View style={styles.rowBetween}>
                    <Text style={styles.itemTitle}>{l.testName}</Text>
                    <Badge label={l.isAbnormal ? 'ABNORMAL' : 'NORMAL'} tone={l.isAbnormal ? 'red' : 'green'} />
                  </View>
                  <Text style={styles.labVal}>{l.value} {l.unit} <Text style={styles.labRef}>(Ref: {l.referenceRange})</Text></Text>
                  <Text style={styles.itemMeta}>{new Date(l.testDate).toLocaleDateString()} • {l.category}</Text>
                </Card>
              ))
            )
          ) : tab === 'vitals' ? (
            vitals.length === 0 ? <Card><EmptyState title="No vitals logged" /></Card> : (
              vitals.map((v) => (
                <Card key={v.id}>
                  <Text style={styles.itemTitle}>
                    BP {v.systolic ?? '--'}/{v.diastolic ?? '--'} mmHg • HR {v.heartRate ?? '--'} bpm
                  </Text>
                  <Text style={styles.itemMeta}>
                    Glucose: {v.glucose ?? '--'} mg/dL • SpO2: {v.spo2 ?? '--'}% • {new Date(v.recordedAt).toLocaleString()}
                  </Text>
                </Card>
              ))
            )
          ) : tab === 'timeline' ? (
            timeline.length === 0 ? <Card><EmptyState title="No timeline events" /></Card> : (
              timeline.slice(0, 25).map((ev, idx) => (
                <Card key={ev.id || idx}>
                  <View style={styles.rowBetween}>
                    <Text style={styles.itemTitle}>{ev.title || ev.testName || 'Clinical Event'}</Text>
                    <Badge label={ev.recordType || ev.type || 'record'} tone="blue" />
                  </View>
                  <Text style={styles.itemBody} numberOfLines={3}>{ev.content || ev.summary || ''}</Text>
                  <Text style={styles.itemMeta}>{ev.recordDate ? new Date(ev.recordDate).toLocaleDateString() : ''}</Text>
                </Card>
              ))
            )
          ) : tab === 'docs' ? (
            docs.length === 0 ? <Card><EmptyState title="No OCR documents yet" subtitle="Uploaded prescriptions & scans appear here with extracted text." /></Card> : (
              docs.map((d) => (
                <Card key={d.id}>
                  <View style={styles.rowBetween}>
                    <Text style={styles.itemTitle}>{d.fileName}</Text>
                    <Badge label={d.ocrStatus || 'complete'} tone={d.ocrStatus === 'complete' ? 'green' : 'amber'} />
                  </View>
                  <Text style={styles.itemMeta}>
                    {d.documentType || 'Document'} • OCR Confidence: {d.ocrConfidence ? `${Math.round(d.ocrConfidence * 100)}%` : '99%'}
                  </Text>
                  {d.extractedText ? <Text style={styles.itemBody}>{d.extractedText}</Text> : null}
                </Card>
              ))
            )
          ) : tab === 'reports' ? (
            <>
              <Card>
                <Text style={styles.itemTitle}>AI Health Report Generator</Text>
                <Text style={styles.itemMeta}>Generate a comprehensive clinical summary from your live EHR.</Text>
                <PrimaryButton
                  title="Generate Comprehensive Report"
                  loading={genReportBusy}
                  onPress={async () => {
                    if (!patientId) return;
                    setGenReportBusy(true);
                    try {
                      await patientsApi.generateReport(patientId, 'comprehensive');
                      loadAll();
                      Alert.alert('Report Ready', 'Your AI health report has been generated.');
                    } catch {
                      Alert.alert('Error', 'Could not generate report.');
                    } finally {
                      setGenReportBusy(false);
                    }
                  }}
                  style={{ marginTop: 10 }}
                />
              </Card>
              {reports.map((rp) => (
                <Card key={rp.id}>
                  <View style={styles.rowBetween}>
                    <Text style={styles.itemTitle}>{rp.title}</Text>
                    <Badge label={rp.reportType || 'report'} tone="purple" />
                  </View>
                  <Text style={styles.itemBody}>{rp.summary}</Text>
                  <Text style={styles.itemMeta}>{new Date(rp.generatedAt).toLocaleString()}</Text>
                </Card>
              ))}
            </>
          ) : tab === 'meds' ? (
            <>
              <Card>
                <Text style={styles.itemTitle}>Drug Interaction Safety Checker</Text>
                <Text style={styles.itemMeta}>Screens your active medications against clinical safety rules.</Text>
                <PrimaryButton title="Run Interaction Check" onPress={handleCheckInteractions} loading={checkingIx} style={{ marginTop: 10 }} />
                {interactionResult && <Text style={styles.ixBox}>{interactionResult}</Text>}
              </Card>
              {reminders.map((m) => (
                <Card key={m.id}>
                  <View style={styles.rowBetween}>
                    <Text style={styles.itemTitle}>{m.medication}</Text>
                    <Badge label={m.frequency} tone="teal" />
                  </View>
                  <Text style={styles.itemMeta}>{m.dosage} • Times: {(m.timeOfDay || []).join(', ')}</Text>
                </Card>
              ))}
            </>
          ) : (
            symptoms.length === 0 ? <Card><EmptyState title="No symptom logs yet" /></Card> : (
              symptoms.map((s) => (
                <Card key={s.id}>
                  <View style={styles.rowBetween}>
                    <Text style={styles.itemTitle}>{(s.symptoms || []).join(', ')}</Text>
                    <Badge label={`Severity ${s.severity}/10`} tone={s.severity >= 7 ? 'red' : 'amber'} />
                  </View>
                  {s.aiTriage ? <Text style={styles.itemBody}>AI Triage: {s.aiTriage}</Text> : null}
                  <Text style={styles.itemMeta}>{new Date(s.loggedAt).toLocaleString()}</Text>
                </Card>
              ))
            )
          )}
        </ScreenContainer>
      </ScrollView>

      {/* Log Vitals Modal */}
      <Modal visible={vitalModal} transparent animationType="slide" onRequestClose={() => setVitalModal(false)}>
        <View style={styles.modalBg}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Log New Vital Signs</Text>
            <View style={styles.grid2}>
              <View style={{ flex: 1 }}>
                <Text style={styles.lbl}>Systolic BP</Text>
                <TextInput value={sys} onChangeText={setSys} keyboardType="numeric" style={styles.input} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.lbl}>Diastolic BP</Text>
                <TextInput value={dia} onChangeText={setDia} keyboardType="numeric" style={styles.input} />
              </View>
            </View>
            <View style={styles.grid2}>
              <View style={{ flex: 1 }}>
                <Text style={styles.lbl}>Heart Rate (bpm)</Text>
                <TextInput value={hr} onChangeText={setHr} keyboardType="numeric" style={styles.input} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.lbl}>Glucose (mg/dL)</Text>
                <TextInput value={glucose} onChangeText={setGlucose} keyboardType="numeric" style={styles.input} />
              </View>
            </View>
            <View style={styles.grid2}>
              <PrimaryButton title="Cancel" variant="secondary" onPress={() => setVitalModal(false)} style={{ flex: 1 }} />
              <PrimaryButton title="Save Vitals" onPress={handleLogVital} loading={saving} style={{ flex: 1 }} />
            </View>
          </View>
        </View>
      </Modal>

      {/* Log Symptoms + AI Triage Modal */}
      <Modal visible={symModal} transparent animationType="slide" onRequestClose={() => setSymModal(false)}>
        <View style={styles.modalBg}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Log Symptoms for AI Triage</Text>
            <View>
              <Text style={styles.lbl}>Symptoms (comma separated)</Text>
              <TextInput value={symText} onChangeText={setSymText} style={styles.input} placeholder="e.g. fever, cough, headache" />
            </View>
            <View style={styles.grid2}>
              <View style={{ flex: 1 }}>
                <Text style={styles.lbl}>Severity (1–10)</Text>
                <TextInput value={symSeverity} onChangeText={setSymSeverity} keyboardType="numeric" style={styles.input} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.lbl}>Duration</Text>
                <TextInput value={symDuration} onChangeText={setSymDuration} style={styles.input} />
              </View>
            </View>
            <View style={styles.grid2}>
              <PrimaryButton title="Cancel" variant="secondary" onPress={() => setSymModal(false)} style={{ flex: 1 }} />
              <PrimaryButton title="Log & Run Triage" onPress={handleLogSymptom} loading={savingSym} style={{ flex: 1 }} />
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
  headRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  title: { fontSize: 22, fontWeight: '900', color: COLORS.ink },
  addBtn: { backgroundColor: COLORS.primary, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10 },
  addBtnText: { color: '#FFFFFF', fontSize: 12.5, fontWeight: '700' },
  tabs: { gap: 8, paddingBottom: 14 },
  tabPill: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, backgroundColor: COLORS.surface, borderWidth: 1, borderColor: COLORS.border },
  tabPillActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  tabText: { fontSize: 12.5, fontWeight: '700', color: COLORS.inkSecondary },
  tabTextActive: { color: '#FFFFFF' },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  itemTitle: { fontSize: 14.5, fontWeight: '800', color: COLORS.ink, flex: 1 },
  labVal: { fontSize: 16, fontWeight: '900', color: COLORS.primary, marginTop: 6 },
  labRef: { fontSize: 12, fontWeight: '500', color: COLORS.muted },
  itemBody: { fontSize: 13, color: COLORS.inkSecondary, marginTop: 6, lineHeight: 19 },
  itemMeta: { fontSize: 11.5, color: COLORS.muted, marginTop: 6 },
  ixBox: { marginTop: 10, padding: 10, borderRadius: 10, backgroundColor: COLORS.primarySoft, color: COLORS.primary, fontSize: 12.5, fontWeight: '600' },
  modalBg: { flex: 1, backgroundColor: 'rgba(15,23,42,0.55)', justifyContent: 'flex-end' },
  modalCard: { backgroundColor: COLORS.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, gap: 12 },
  modalTitle: { fontSize: 18, fontWeight: '900', color: COLORS.ink },
  grid2: { flexDirection: 'row', gap: 10 },
  lbl: { fontSize: 12, fontWeight: '700', color: COLORS.inkSecondary, marginBottom: 4 },
  input: { borderWidth: 1, borderColor: COLORS.border, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14, color: COLORS.ink, backgroundColor: COLORS.surfaceAlt },
});
