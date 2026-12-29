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
import { useAuth } from '../contexts/AuthContext';
import { patientsApi } from '../api/endpoints';
import { COLORS } from '../theme/theme';
import {
  Badge,
  Card,
  EmptyState,
  InlineAlert,
  InputField,
  PageHero,
  PrimaryButton,
  ScreenContainer,
  TopBar,
} from '../components/UI';

type TabKey = 'labs' | 'vitals' | 'timeline' | 'docs' | 'reports' | 'meds' | 'symptoms';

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
      setTab('vitals');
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
        notes: 'Logged from HealthSphere Mobile',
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

  const handleGenerateReport = async () => {
    if (!patientId) return;
    setGenReportBusy(true);
    try {
      await patientsApi.generateReport(patientId, 'comprehensive');
      Alert.alert('Report Generated', 'Comprehensive clinical summary has been created.');
      loadAll();
    } catch {
      Alert.alert('Error', 'Could not generate clinical report.');
    } finally {
      setGenReportBusy(false);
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
              loadAll();
            }}
          />
        }
      >
        <ScreenContainer>
          <TopBar roleLabel="Records" />

          <PageHero
            title="Health Records Hub"
            subtitle="Labs, vitals, timeline, OCR documents, reports, medications, and symptom triage."
            footer={
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <PrimaryButton
                  title="Log Vitals"
                  icon="add-outline"
                  size="sm"
                  onPress={() => setVitalModal(true)}
                  style={{ flex: 1 }}
                />
                <PrimaryButton
                  title="Log Symptoms"
                  icon="pulse-outline"
                  variant="secondary"
                  size="sm"
                  onPress={() => setSymModal(true)}
                  style={{ flex: 1 }}
                />
              </View>
            }
          />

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
              <TouchableOpacity
                key={k}
                onPress={() => setTab(k)}
                style={[styles.tabPill, tab === k && styles.tabPillActive]}
              >
                <Text style={[styles.tabText, tab === k && styles.tabTextActive]}>{lbl}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          {loading ? (
            <ActivityIndicator size="large" color={COLORS.primary} style={{ marginTop: 32 }} />
          ) : (
            <>
              {tab === 'labs' &&
                (labs.length === 0 ? (
                  <Card><EmptyState title="No lab results yet" icon="flask-outline" /></Card>
                ) : (
                  labs.slice(0, 25).map((l) => (
                    <Card key={l.id}>
                      <View style={styles.rowBetween}>
                        <Text style={styles.itemTitle}>{l.testName}</Text>
                        <Badge label={l.isAbnormal ? 'Abnormal' : 'Normal'} tone={l.isAbnormal ? 'red' : 'green'} />
                      </View>
                      <Text style={styles.labValue}>
                        {l.value} {l.unit} <Text style={styles.metaInline}>(Ref: {l.referenceRange})</Text>
                      </Text>
                      <Text style={styles.meta}>{new Date(l.testDate || l.createdAt).toLocaleDateString()}</Text>
                    </Card>
                  ))
                ))}

              {tab === 'vitals' &&
                (vitals.length === 0 ? (
                  <Card><EmptyState title="No vitals logged" icon="pulse-outline" /></Card>
                ) : (
                  vitals.slice(0, 20).map((v) => (
                    <Card key={v.id}>
                      <View style={styles.rowBetween}>
                        <Text style={styles.itemTitle}>BP {v.systolic ?? '--'}/{v.diastolic ?? '--'} mmHg</Text>
                        <Text style={styles.meta}>{new Date(v.recordedAt).toLocaleDateString()}</Text>
                      </View>
                      <Text style={styles.meta}>
                        HR: {v.heartRate ?? '--'} bpm · SpO2: {v.spo2 ?? '--'}% · Glucose: {v.glucose ?? '--'} mg/dL
                      </Text>
                    </Card>
                  ))
                ))}

              {tab === 'timeline' &&
                (timeline.length === 0 ? (
                  <Card><EmptyState title="No timeline events" icon="time-outline" /></Card>
                ) : (
                  timeline.slice(0, 25).map((ev, i) => (
                    <Card key={ev.id || i}>
                      <View style={styles.rowBetween}>
                        <Text style={styles.itemTitle}>{ev.title || ev.testName || ev.recordType || 'Clinical Event'}</Text>
                        <Badge label={ev.recordType || ev.type || 'record'} tone="blue" />
                      </View>
                      {ev.content ? <Text style={styles.body} numberOfLines={3}>{ev.content}</Text> : null}
                      <Text style={styles.meta}>{new Date(ev.recordDate || ev.date || ev.createdAt).toLocaleDateString()}</Text>
                    </Card>
                  ))
                ))}

              {tab === 'docs' &&
                (docs.length === 0 ? (
                  <Card><EmptyState title="No OCR documents" subtitle="Uploaded lab PDFs and prescriptions appear here." icon="document-outline" /></Card>
                ) : (
                  docs.map((d) => (
                    <Card key={d.id}>
                      <View style={styles.rowBetween}>
                        <Text style={styles.itemTitle} numberOfLines={1}>{d.fileName}</Text>
                        <Badge label={d.ocrStatus || 'complete'} tone={d.ocrStatus === 'complete' ? 'green' : 'amber'} />
                      </View>
                      {d.extractedText ? <Text style={styles.body} numberOfLines={4}>{d.extractedText}</Text> : null}
                      <Text style={styles.meta}>
                        Confidence: {d.ocrConfidence ? `${Math.round(d.ocrConfidence * 100)}%` : 'Verified'}
                      </Text>
                    </Card>
                  ))
                ))}

              {tab === 'reports' && (
                <>
                  <Card>
                    <Text style={styles.itemTitle}>AI Clinical Summary Report</Text>
                    <Text style={styles.meta}>Synthesize your 12-month labs, vitals, and medications into a shareable report.</Text>
                    <PrimaryButton
                      title="Generate Comprehensive Report"
                      icon="document-text-outline"
                      size="sm"
                      onPress={handleGenerateReport}
                      loading={genReportBusy}
                      style={{ marginTop: 10 }}
                    />
                  </Card>
                  {reports.length === 0 ? (
                    <Card><EmptyState title="No generated reports yet" icon="document-text-outline" /></Card>
                  ) : (
                    reports.map((rp) => (
                      <Card key={rp.id}>
                        <View style={styles.rowBetween}>
                          <Text style={styles.itemTitle}>{rp.title || 'Health Report'}</Text>
                          <Badge label={rp.reportType || 'summary'} tone="purple" />
                        </View>
                        <Text style={styles.body} numberOfLines={4}>{rp.summary}</Text>
                        <Text style={styles.meta}>{new Date(rp.createdAt).toLocaleDateString()}</Text>
                      </Card>
                    ))
                  )}
                </>
              )}

              {tab === 'meds' && (
                <>
                  <Card>
                    <Text style={styles.itemTitle}>Multi-Drug Interaction Screening</Text>
                    <Text style={styles.meta}>Screen active prescriptions against clinically significant interaction pairs.</Text>
                    <PrimaryButton
                      title="Run Safety Check"
                      icon="shield-checkmark-outline"
                      size="sm"
                      onPress={handleCheckInteractions}
                      loading={checkingIx}
                      style={{ marginTop: 10 }}
                    />
                    {interactionResult ? (
                      <View style={{ marginTop: 10 }}>
                        <InlineAlert message={interactionResult} tone="blue" />
                      </View>
                    ) : null}
                  </Card>
                  {reminders.length === 0 ? (
                    <Card><EmptyState title="No medication reminders" icon="medkit-outline" /></Card>
                  ) : (
                    reminders.map((m) => (
                      <Card key={m.id}>
                        <View style={styles.rowBetween}>
                          <Text style={styles.itemTitle}>{m.medication}</Text>
                          <Badge label={m.isActive ? 'Active' : 'Paused'} tone={m.isActive ? 'green' : 'amber'} />
                        </View>
                        <Text style={styles.meta}>{m.dosage} · {m.frequency}</Text>
                      </Card>
                    ))
                  )}
                </>
              )}

              {tab === 'symptoms' &&
                (symptoms.length === 0 ? (
                  <Card><EmptyState title="No symptoms logged" subtitle="Tap Log Symptoms above for AI urgency triage." icon="pulse-outline" /></Card>
                ) : (
                  symptoms.map((s) => (
                    <Card key={s.id}>
                      <View style={styles.rowBetween}>
                        <Text style={styles.itemTitle}>{(s.symptoms || []).join(', ')}</Text>
                        <Badge label={`Severity ${s.severity}/10`} tone={s.severity >= 7 ? 'red' : 'amber'} />
                      </View>
                      {s.aiTriage ? <Text style={styles.body}>{s.aiTriage}</Text> : null}
                      <Text style={styles.meta}>
                        Duration: {s.duration || '--'} · {new Date(s.loggedAt).toLocaleDateString()}
                      </Text>
                    </Card>
                  ))
                ))}
            </>
          )}
        </ScreenContainer>
      </ScrollView>

      {/* Log Vitals Modal */}
      <Modal visible={vitalModal} transparent animationType="slide" onRequestClose={() => setVitalModal(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Log Vital Signs</Text>
              <TouchableOpacity onPress={() => setVitalModal(false)}>
                <Ionicons name="close" size={22} color={COLORS.muted} />
              </TouchableOpacity>
            </View>
            <InputField label="Systolic BP (mmHg)" value={sys} onChangeText={setSys} keyboardType="numeric" />
            <InputField label="Diastolic BP (mmHg)" value={dia} onChangeText={setDia} keyboardType="numeric" />
            <InputField label="Heart Rate (bpm)" value={hr} onChangeText={setHr} keyboardType="numeric" />
            <InputField label="Blood Glucose (mg/dL)" value={glucose} onChangeText={setGlucose} keyboardType="numeric" />
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <PrimaryButton title="Cancel" variant="secondary" onPress={() => setVitalModal(false)} style={{ flex: 1 }} />
              <PrimaryButton title="Save Vitals" onPress={handleLogVital} loading={saving} style={{ flex: 1 }} />
            </View>
          </View>
        </View>
      </Modal>

      {/* Log Symptoms Modal */}
      <Modal visible={symModal} transparent animationType="slide" onRequestClose={() => setSymModal(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Log Symptoms for AI Triage</Text>
              <TouchableOpacity onPress={() => setSymModal(false)}>
                <Ionicons name="close" size={22} color={COLORS.muted} />
              </TouchableOpacity>
            </View>
            <InputField label="Symptoms (comma-separated)" value={symText} onChangeText={setSymText} />
            <InputField label="Severity (1–10)" value={symSeverity} onChangeText={setSymSeverity} keyboardType="numeric" />
            <InputField label="Duration" value={symDuration} onChangeText={setSymDuration} placeholder="e.g. 2 days" />
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <PrimaryButton title="Cancel" variant="secondary" onPress={() => setSymModal(false)} style={{ flex: 1 }} />
              <PrimaryButton title="Submit & Triage" onPress={handleLogSymptom} loading={savingSym} style={{ flex: 1 }} />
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
  tabPill: {
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  tabPillActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  tabText: { fontSize: 12, fontWeight: '600', color: COLORS.inkSecondary },
  tabTextActive: { color: '#FFFFFF', fontWeight: '700' },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  itemTitle: { fontSize: 14.5, fontWeight: '700', color: COLORS.ink, flex: 1 },
  labValue: { fontSize: 16, fontWeight: '800', color: COLORS.primary, marginTop: 4 },
  metaInline: { fontSize: 12, fontWeight: '500', color: COLORS.muted },
  body: { fontSize: 13, color: COLORS.inkSecondary, lineHeight: 19, marginTop: 6 },
  meta: { fontSize: 12, color: COLORS.muted, marginTop: 4 },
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
