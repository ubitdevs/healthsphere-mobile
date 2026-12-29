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
import { COLORS, SHADOW } from '../theme/theme';
import {
  ActionButton,
  BannerAlert,
  EmptyView,
  FilledInput,
  MobileHeader,
  ScreenContainer,
  SheetHandle,
  StatusPill,
  SurfaceCard,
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

  const [vitalModal, setVitalModal] = useState(false);
  const [sys, setSys] = useState('124');
  const [dia, setDia] = useState('80');
  const [hr, setHr] = useState('72');
  const [glucose, setGlucose] = useState('108');
  const [saving, setSaving] = useState(false);

  const [symModal, setSymModal] = useState(false);
  const [symText, setSymText] = useState('mild headache, fatigue');
  const [symSeverity, setSymSeverity] = useState('4');
  const [symDuration, setSymDuration] = useState('2 days');
  const [savingSym, setSavingSym] = useState(false);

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
      const meds = user?.patient?.medications?.length ? user.patient.medications : ['Aspirin', 'Warfarin', 'Metformin'];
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
      Alert.alert('Report Ready', 'Comprehensive clinical summary generated.');
      loadAll();
    } catch {
      Alert.alert('Error', 'Could not generate report.');
    } finally {
      setGenReportBusy(false);
    }
  };

  const categories: { key: TabKey; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
    { key: 'labs', label: `Labs (${labs.length})`, icon: 'flask-outline' },
    { key: 'vitals', label: `Vitals (${vitals.length})`, icon: 'heart-outline' },
    { key: 'timeline', label: `Timeline`, icon: 'time-outline' },
    { key: 'docs', label: `OCR Docs`, icon: 'document-outline' },
    { key: 'reports', label: `Reports`, icon: 'reader-outline' },
    { key: 'meds', label: `Meds`, icon: 'medkit-outline' },
    { key: 'symptoms', label: `Symptoms`, icon: 'pulse-outline' },
  ];

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} tintColor={COLORS.primary} onRefresh={() => { setRefreshing(true); loadAll(); }} />
        }
      >
        <ScreenContainer>
          <MobileHeader
            eyebrow="Health Vault"
            title="Medical Records"
            right={
              <TouchableOpacity
                onPress={() => (tab === 'symptoms' ? setSymModal(true) : setVitalModal(true))}
                style={[styles.fabMini, SHADOW.floating]}
              >
                <Ionicons name="add" size={22} color="#FFFFFF" />
              </TouchableOpacity>
            }
          />

          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabs}>
            {categories.map((c) => {
              const active = tab === c.key;
              return (
                <TouchableOpacity
                  key={c.key}
                  onPress={() => setTab(c.key)}
                  style={[styles.pill, SHADOW.soft, active && styles.pillActive]}
                >
                  <Ionicons name={c.icon} size={15} color={active ? '#FFFFFF' : COLORS.muted} />
                  <Text style={[styles.pillTxt, active && styles.pillTxtActive]}>{c.label}</Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {loading ? (
            <ActivityIndicator size="large" color={COLORS.primary} style={{ marginTop: 32 }} />
          ) : (
            <>
              {tab === 'labs' &&
                (labs.length === 0 ? (
                  <SurfaceCard><EmptyView icon="flask-outline" title="No lab results yet" /></SurfaceCard>
                ) : (
                  labs.slice(0, 25).map((l) => (
                    <SurfaceCard key={l.id}>
                      <View style={styles.rowBetween}>
                        <Text style={styles.title}>{l.testName}</Text>
                        <StatusPill label={l.isAbnormal ? 'Flagged' : 'Normal'} tone={l.isAbnormal ? 'rose' : 'emerald'} />
                      </View>
                      <Text style={styles.bigVal}>
                        {l.value} <Text style={styles.unit}>{l.unit}</Text>
                      </Text>
                      <Text style={styles.meta}>Ref: {l.referenceRange} · {new Date(l.testDate || l.createdAt).toLocaleDateString()}</Text>
                    </SurfaceCard>
                  ))
                ))}

              {tab === 'vitals' && (
                <>
                  <ActionButton title="Log Vital Signs" icon="add-circle" variant="tonal" size="md" onPress={() => setVitalModal(true)} style={{ marginBottom: 14 }} />
                  {vitals.length === 0 ? (
                    <SurfaceCard><EmptyView icon="heart-outline" title="No vitals logged" /></SurfaceCard>
                  ) : (
                    vitals.slice(0, 20).map((v) => (
                      <SurfaceCard key={v.id}>
                        <View style={styles.rowBetween}>
                          <Text style={styles.title}>BP {v.systolic ?? '--'}/{v.diastolic ?? '--'} mmHg</Text>
                          <Text style={styles.meta}>{new Date(v.recordedAt).toLocaleDateString()}</Text>
                        </View>
                        <Text style={styles.meta}>HR {v.heartRate ?? '--'} bpm · SpO2 {v.spo2 ?? '--'}% · Glucose {v.glucose ?? '--'} mg/dL</Text>
                      </SurfaceCard>
                    ))
                  )}
                </>
              )}

              {tab === 'timeline' &&
                (timeline.length === 0 ? (
                  <SurfaceCard><EmptyView icon="time-outline" title="No timeline events" /></SurfaceCard>
                ) : (
                  timeline.slice(0, 25).map((ev, i) => (
                    <SurfaceCard key={ev.id || i}>
                      <View style={styles.rowBetween}>
                        <Text style={styles.title}>{ev.title || ev.testName || ev.recordType || 'Record'}</Text>
                        <StatusPill label={ev.recordType || ev.type || 'visit'} tone="sky" />
                      </View>
                      {ev.content ? <Text style={styles.body} numberOfLines={3}>{ev.content}</Text> : null}
                      <Text style={styles.meta}>{new Date(ev.recordDate || ev.date || ev.createdAt).toLocaleDateString()}</Text>
                    </SurfaceCard>
                  ))
                ))}

              {tab === 'docs' &&
                (docs.length === 0 ? (
                  <SurfaceCard><EmptyView icon="document-outline" title="No OCR documents" subtitle="Uploaded lab PDFs and scans appear here." /></SurfaceCard>
                ) : (
                  docs.map((d) => (
                    <SurfaceCard key={d.id}>
                      <View style={styles.rowBetween}>
                        <Text style={styles.title} numberOfLines={1}>{d.fileName}</Text>
                        <StatusPill label={d.ocrStatus || 'complete'} tone={d.ocrStatus === 'complete' ? 'emerald' : 'amber'} />
                      </View>
                      {d.extractedText ? <Text style={styles.body} numberOfLines={4}>{d.extractedText}</Text> : null}
                    </SurfaceCard>
                  ))
                ))}

              {tab === 'reports' && (
                <>
                  <ActionButton title="Generate AI Clinical Report" icon="sparkles" size="md" onPress={handleGenerateReport} loading={genReportBusy} style={{ marginBottom: 14 }} />
                  {reports.length === 0 ? (
                    <SurfaceCard><EmptyView icon="reader-outline" title="No reports yet" /></SurfaceCard>
                  ) : (
                    reports.map((rp) => (
                      <SurfaceCard key={rp.id}>
                        <View style={styles.rowBetween}>
                          <Text style={styles.title}>{rp.title || 'Health Report'}</Text>
                          <StatusPill label={rp.reportType || 'summary'} tone="indigo" />
                        </View>
                        <Text style={styles.body} numberOfLines={4}>{rp.summary}</Text>
                      </SurfaceCard>
                    ))
                  )}
                </>
              )}

              {tab === 'meds' && (
                <>
                  <SurfaceCard>
                    <Text style={styles.title}>Drug Interaction Safety Check</Text>
                    <Text style={styles.meta}>Screen your active prescriptions for potential clashes.</Text>
                    <ActionButton title="Run Safety Check" icon="shield-checkmark" variant="tonal" size="md" onPress={handleCheckInteractions} loading={checkingIx} style={{ marginTop: 12 }} />
                    {interactionResult ? <View style={{ marginTop: 12 }}><BannerAlert message={interactionResult} tone="sky" /></View> : null}
                  </SurfaceCard>
                  {reminders.length === 0 ? (
                    <SurfaceCard><EmptyView icon="medkit-outline" title="No reminders scheduled" /></SurfaceCard>
                  ) : (
                    reminders.map((m) => (
                      <SurfaceCard key={m.id}>
                        <View style={styles.rowBetween}>
                          <Text style={styles.title}>{m.medication}</Text>
                          <StatusPill label={m.isActive ? 'Active' : 'Paused'} tone={m.isActive ? 'emerald' : 'amber'} />
                        </View>
                        <Text style={styles.meta}>{m.dosage} · {m.frequency}</Text>
                      </SurfaceCard>
                    ))
                  )}
                </>
              )}

              {tab === 'symptoms' && (
                <>
                  <ActionButton title="Log Symptoms for AI Triage" icon="add-circle" variant="tonal" size="md" onPress={() => setSymModal(true)} style={{ marginBottom: 14 }} />
                  {symptoms.length === 0 ? (
                    <SurfaceCard><EmptyView icon="pulse-outline" title="No symptoms logged" /></SurfaceCard>
                  ) : (
                    symptoms.map((s) => (
                      <SurfaceCard key={s.id}>
                        <View style={styles.rowBetween}>
                          <Text style={styles.title}>{(s.symptoms || []).join(', ')}</Text>
                          <StatusPill label={`${s.severity}/10`} tone={s.severity >= 7 ? 'rose' : 'amber'} />
                        </View>
                        {s.aiTriage ? <Text style={styles.body}>{s.aiTriage}</Text> : null}
                        <Text style={styles.meta}>Duration: {s.duration || '--'}</Text>
                      </SurfaceCard>
                    ))
                  )}
                </>
              )}
            </>
          )}
        </ScreenContainer>
      </ScrollView>

      <Modal visible={vitalModal} transparent animationType="slide" onRequestClose={() => setVitalModal(false)}>
        <View style={styles.backdrop}>
          <View style={styles.sheet}>
            <SheetHandle />
            <Text style={styles.sheetTitle}>Log Vital Signs</Text>
            <FilledInput label="Systolic BP (mmHg)" value={sys} onChangeText={setSys} keyboardType="numeric" />
            <FilledInput label="Diastolic BP (mmHg)" value={dia} onChangeText={setDia} keyboardType="numeric" />
            <FilledInput label="Heart Rate (bpm)" value={hr} onChangeText={setHr} keyboardType="numeric" />
            <FilledInput label="Blood Glucose (mg/dL)" value={glucose} onChangeText={setGlucose} keyboardType="numeric" />
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <ActionButton title="Cancel" variant="outline" size="md" onPress={() => setVitalModal(false)} style={{ flex: 1 }} />
              <ActionButton title="Save" size="md" onPress={handleLogVital} loading={saving} style={{ flex: 1 }} />
            </View>
          </View>
        </View>
      </Modal>

      <Modal visible={symModal} transparent animationType="slide" onRequestClose={() => setSymModal(false)}>
        <View style={styles.backdrop}>
          <View style={styles.sheet}>
            <SheetHandle />
            <Text style={styles.sheetTitle}>Log Symptoms</Text>
            <FilledInput label="Symptoms (comma-separated)" value={symText} onChangeText={setSymText} />
            <FilledInput label="Severity (1–10)" value={symSeverity} onChangeText={setSymSeverity} keyboardType="numeric" />
            <FilledInput label="Duration" value={symDuration} onChangeText={setSymDuration} />
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <ActionButton title="Cancel" variant="outline" size="md" onPress={() => setSymModal(false)} style={{ flex: 1 }} />
              <ActionButton title="Submit" size="md" onPress={handleLogSymptom} loading={savingSym} style={{ flex: 1 }} />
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
  fabMini: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabs: { gap: 8, paddingBottom: 16 },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 999,
    backgroundColor: COLORS.surface,
  },
  pillActive: { backgroundColor: COLORS.primary },
  pillTxt: { fontSize: 12.5, fontWeight: '700', color: COLORS.inkSecondary },
  pillTxtActive: { color: '#FFFFFF' },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  title: { fontSize: 15, fontWeight: '700', color: COLORS.ink, flex: 1 },
  bigVal: { fontSize: 22, fontWeight: '800', color: COLORS.primary, marginTop: 6 },
  unit: { fontSize: 13, fontWeight: '600', color: COLORS.muted },
  body: { fontSize: 13.5, color: COLORS.inkSecondary, lineHeight: 20, marginTop: 8 },
  meta: { fontSize: 12, color: COLORS.muted, marginTop: 5 },
  backdrop: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.45)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: COLORS.surface, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 22 },
  sheetTitle: { fontSize: 20, fontWeight: '800', color: COLORS.ink, marginBottom: 14 },
});
