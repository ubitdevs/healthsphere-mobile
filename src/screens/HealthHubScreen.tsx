import React, { useCallback, useEffect, useState } from 'react';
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
import { patientsApi } from '../api/endpoints';
import { COLORS, SHADOW } from '../theme/theme';
import {
  ActionButton,
  BannerAlert,
  EmptyView,
  FilledInput,
  MobileHeader,
  ScreenContainer,
  SectionGroup,
  SectionListRow,
  SheetHandle,
  StatusPill,
  SubScreenHeader,
  SurfaceCard,
} from '../components/UI';
import { formatDate, formatEnum, formatNumber, statusTone, stripEmojis } from '../utils/format';

type SectionKey = null | 'labs' | 'vitals' | 'timeline' | 'docs' | 'meds' | 'reports' | 'symptoms';

export default function HealthHubScreen() {
  const { user } = useAuth();
  const patientId = user?.patient?.id;
  const [section, setSection] = useState<SectionKey>(null);
  const [labFilter, setLabFilter] = useState<'all' | 'flagged'>('all');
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
  const [feedback, setFeedback] = useState<{ tone: 'emerald' | 'rose'; text: string } | null>(null);

  const [detailItem, setDetailItem] = useState<{ title: string; badge: string; body: string; meta: string } | null>(null);

  const [vitalModal, setVitalModal] = useState(false);
  const [sys, setSys] = useState('124');
  const [dia, setDia] = useState('80');
  const [hr, setHr] = useState('72');
  const [glucose, setGlucose] = useState('108');
  const [saving, setSaving] = useState(false);

  const [symModal, setSymModal] = useState(false);
  const [symText, setSymText] = useState('');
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
      setSection('vitals');
      setFeedback({ tone: 'emerald', text: 'Vital signs saved to your health record.' });
      loadAll();
    } catch {
      setFeedback({ tone: 'rose', text: 'Could not save vital signs right now.' });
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
      setSymText('');
      setSection('symptoms');
      setFeedback({ tone: 'emerald', text: 'Symptoms logged for clinical triage.' });
      loadAll();
    } catch {
      setFeedback({ tone: 'rose', text: 'Could not log symptoms.' });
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
      setFeedback({ tone: 'emerald', text: 'Comprehensive AI clinical summary generated.' });
      loadAll();
    } catch {
      setFeedback({ tone: 'rose', text: 'Could not generate report right now.' });
    } finally {
      setGenReportBusy(false);
    }
  };

  const flaggedLabsCount = labs.filter((l) => l.isAbnormal).length;
  const displayedLabs = labFilter === 'flagged' ? labs.filter((l) => l.isAbnormal) : labs;
  const latestVital = vitals[0];

  const sectionMeta: Record<Exclude<SectionKey, null>, { title: string; subtitle: string }> = {
    labs: { title: 'Lab Results', subtitle: `${labs.length} total · ${flaggedLabsCount} flagged` },
    vitals: { title: 'Vital Signs', subtitle: `${vitals.length} recorded readings` },
    timeline: { title: 'Medical Timeline', subtitle: `${timeline.length} clinical events` },
    docs: { title: 'OCR Documents', subtitle: `${docs.length} scanned reports` },
    meds: { title: 'Medications & Safety', subtitle: `${reminders.length} active schedules` },
    reports: { title: 'AI Clinical Reports', subtitle: `${reports.length} generated summaries` },
    symptoms: { title: 'Symptom Triage', subtitle: `${symptoms.length} logged entries` },
  };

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
          {section === null ? (
            <>
              <MobileHeader
                eyebrow="Health Vault"
                title="Medical Records"
                subtitle="Organized clinical sections for your care"
                right={
                  <TouchableOpacity onPress={() => setVitalModal(true)} style={[styles.fabMini, SHADOW.floating]}>
                    <Ionicons name="add" size={18} color="#FFFFFF" />
                    <Text style={styles.fabTxt}>Vitals</Text>
                  </TouchableOpacity>
                }
              />

              {feedback ? <BannerAlert tone={feedback.tone} message={feedback.text} /> : null}

              {loading ? (
                <ActivityIndicator size="large" color={COLORS.primary} style={{ marginTop: 48 }} />
              ) : (
                <>
                  <SectionGroup title="Clinical Records">
                    <SectionListRow
                      isFirst
                      icon="flask-outline"
                      iconBg={COLORS.skyBg}
                      iconColor={COLORS.sky}
                      title="Lab Results"
                      subtitle={flaggedLabsCount > 0 ? `${flaggedLabsCount} markers flagged for review` : 'All biomarkers normal'}
                      rightText={String(labs.length)}
                      onPress={() => { setFeedback(null); setSection('labs'); }}
                    />
                    <SectionListRow
                      icon="heart-outline"
                      iconBg={COLORS.roseBg}
                      iconColor={COLORS.rose}
                      title="Vital Signs"
                      subtitle={latestVital ? `Latest BP ${formatNumber(latestVital.systolic, 0)}/${formatNumber(latestVital.diastolic, 0)} · SpO2 ${formatNumber(latestVital.spo2, 1)}%` : 'Track BP, heart rate & glucose'}
                      rightText={String(vitals.length)}
                      onPress={() => { setFeedback(null); setSection('vitals'); }}
                    />
                    <SectionListRow
                      icon="time-outline"
                      iconBg={COLORS.primarySoft}
                      iconColor={COLORS.primary}
                      title="Medical Timeline"
                      subtitle="Visits, labs, imaging & vaccinations"
                      rightText={String(timeline.length)}
                      onPress={() => { setFeedback(null); setSection('timeline'); }}
                    />
                    <SectionListRow
                      icon="document-text-outline"
                      iconBg={COLORS.amberBg}
                      iconColor={COLORS.amber}
                      title="OCR Documents"
                      subtitle="Scanned lab PDFs & extracted text"
                      rightText={String(docs.length)}
                      onPress={() => { setFeedback(null); setSection('docs'); }}
                    />
                  </SectionGroup>

                  <SectionGroup title="Care & Safety Tools">
                    <SectionListRow
                      isFirst
                      icon="medkit-outline"
                      iconBg={COLORS.emeraldBg}
                      iconColor={COLORS.emerald}
                      title="Medications & Drug Safety"
                      subtitle="Reminders & drug interaction screening"
                      rightText={String(reminders.length)}
                      onPress={() => { setFeedback(null); setSection('meds'); }}
                    />
                    <SectionListRow
                      icon="reader-outline"
                      iconBg={COLORS.indigoBg}
                      iconColor={COLORS.indigo}
                      title="AI Clinical Reports"
                      subtitle="Generate doctor-ready health summaries"
                      rightText={String(reports.length)}
                      onPress={() => { setFeedback(null); setSection('reports'); }}
                    />
                    <SectionListRow
                      icon="pulse-outline"
                      iconBg={COLORS.roseBg}
                      iconColor={COLORS.rose}
                      title="Symptom Triage Log"
                      subtitle="Record symptoms with AI severity guidance"
                      rightText={String(symptoms.length)}
                      onPress={() => { setFeedback(null); setSection('symptoms'); }}
                    />
                  </SectionGroup>
                </>
              )}
            </>
          ) : (
            <>
              <SubScreenHeader
                backLabel="Medical Records"
                title={sectionMeta[section].title}
                subtitle={sectionMeta[section].subtitle}
                onBack={() => setSection(null)}
                right={
                  section === 'vitals' ? (
                    <ActionButton title="+ Log" size="sm" onPress={() => setVitalModal(true)} />
                  ) : section === 'symptoms' ? (
                    <ActionButton title="+ Log" size="sm" onPress={() => setSymModal(true)} />
                  ) : section === 'reports' ? (
                    <ActionButton title="Generate" icon="sparkles" size="sm" onPress={handleGenerateReport} loading={genReportBusy} />
                  ) : undefined
                }
              />

              {feedback ? <BannerAlert tone={feedback.tone} message={feedback.text} /> : null}

              {section === 'labs' && (
                <>
                  <View style={styles.filterRow}>
                    <TouchableOpacity
                      onPress={() => setLabFilter('all')}
                      style={[styles.miniFilter, labFilter === 'all' && styles.miniFilterActive]}
                    >
                      <Text style={[styles.miniFilterTxt, labFilter === 'all' && styles.miniFilterTxtActive]}>
                        All ({labs.length})
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => setLabFilter('flagged')}
                      style={[styles.miniFilter, labFilter === 'flagged' && styles.miniFilterActive]}
                    >
                      <Text style={[styles.miniFilterTxt, labFilter === 'flagged' && styles.miniFilterTxtActive]}>
                        Flagged ({flaggedLabsCount})
                      </Text>
                    </TouchableOpacity>
                  </View>

                  <View style={[styles.insetCard, SHADOW.soft]}>
                    {displayedLabs.length === 0 ? (
                      <EmptyView icon="flask-outline" title="No lab results in this view" />
                    ) : (
                      displayedLabs.slice(0, 30).map((l, idx) => (
                        <View key={l.id} style={[styles.insetRow, idx > 0 && styles.insetBorder]}>
                          <View style={{ flex: 1, paddingRight: 10 }}>
                            <Text style={styles.title} numberOfLines={1}>{l.testName}</Text>
                            <Text style={styles.meta}>
                              Ref: {l.referenceRange || '--'} · {formatDate(l.testDate || l.createdAt)}
                            </Text>
                          </View>
                          <View style={{ alignItems: 'flex-end', gap: 4 }}>
                            <Text style={[styles.labVal, l.isAbnormal && { color: COLORS.rose }]}>
                              {formatNumber(l.value, 2)} <Text style={styles.unit}>{l.unit}</Text>
                            </Text>
                            <StatusPill label={l.isAbnormal ? 'Flagged' : 'Normal'} tone={l.isAbnormal ? 'rose' : 'emerald'} />
                          </View>
                        </View>
                      ))
                    )}
                  </View>
                </>
              )}

              {section === 'vitals' && (
                vitals.length === 0 ? (
                  <SurfaceCard><EmptyView icon="heart-outline" title="No vitals logged yet" /></SurfaceCard>
                ) : (
                  vitals.slice(0, 20).map((v) => (
                    <SurfaceCard key={v.id} style={{ padding: 14 }}>
                      <View style={styles.rowBetween}>
                        <Text style={styles.title}>Vital Reading</Text>
                        <Text style={styles.dateBadge}>{formatDate(v.recordedAt)}</Text>
                      </View>
                      <View style={styles.vitalGrid}>
                        <View style={styles.vitalBox}>
                          <Text style={styles.vitalBoxLbl}>BP</Text>
                          <Text style={styles.vitalBoxVal}>{formatNumber(v.systolic, 0)}/{formatNumber(v.diastolic, 0)}</Text>
                        </View>
                        <View style={styles.vitalBox}>
                          <Text style={styles.vitalBoxLbl}>Heart</Text>
                          <Text style={styles.vitalBoxVal}>{formatNumber(v.heartRate, 0)} bpm</Text>
                        </View>
                        <View style={styles.vitalBox}>
                          <Text style={styles.vitalBoxLbl}>SpO2</Text>
                          <Text style={styles.vitalBoxVal}>{formatNumber(v.spo2, 1)}%</Text>
                        </View>
                        <View style={styles.vitalBox}>
                          <Text style={styles.vitalBoxLbl}>Glucose</Text>
                          <Text style={styles.vitalBoxVal}>{formatNumber(v.glucose, 0)}</Text>
                        </View>
                      </View>
                    </SurfaceCard>
                  ))
                )
              )}

              {section === 'timeline' && (
                <View style={[styles.insetCard, SHADOW.soft]}>
                  {timeline.length === 0 ? (
                    <EmptyView icon="time-outline" title="No timeline events" />
                  ) : (
                    timeline.slice(0, 25).map((ev, i) => (
                      <View key={ev.id || i} style={[styles.insetBlock, i > 0 && styles.insetBorder]}>
                        <View style={styles.rowBetween}>
                          <Text style={styles.title} numberOfLines={1}>
                            {stripEmojis(ev.title || ev.testName || ev.recordType || 'Clinical Event')}
                          </Text>
                          <StatusPill label={ev.recordType || ev.type || 'visit'} tone={statusTone(ev.recordType || ev.type)} />
                        </View>
                        {ev.content ? <Text style={styles.body} numberOfLines={3}>{stripEmojis(ev.content)}</Text> : null}
                        <Text style={styles.meta}>{formatDate(ev.recordDate || ev.date || ev.createdAt)}</Text>
                      </View>
                    ))
                  )}
                </View>
              )}

              {section === 'docs' && (
                <View style={[styles.insetCard, SHADOW.soft]}>
                  {docs.length === 0 ? (
                    <EmptyView icon="document-outline" title="No OCR documents" subtitle="Uploaded lab PDFs and scans appear here." />
                  ) : (
                    docs.map((d, idx) => (
                      <SectionListRow
                        key={d.id}
                        isFirst={idx === 0}
                        icon="document-text-outline"
                        iconBg={COLORS.amberBg}
                        iconColor={COLORS.amber}
                        title={d.fileName || 'Document'}
                        subtitle={stripEmojis(d.extractedText || 'Tap to view extracted text')}
                        rightSlot={<StatusPill label={d.ocrStatus || 'complete'} tone={statusTone(d.ocrStatus || 'complete')} />}
                        onPress={() =>
                          setDetailItem({
                            title: d.fileName || 'Document',
                            badge: d.ocrStatus || 'complete',
                            body: stripEmojis(d.extractedText || 'No extracted text available.'),
                            meta: formatDate(d.createdAt),
                          })
                        }
                      />
                    ))
                  )}
                </View>
              )}

              {section === 'reports' && (
                <View style={[styles.insetCard, SHADOW.soft]}>
                  {reports.length === 0 ? (
                    <EmptyView icon="reader-outline" title="No reports yet" subtitle="Tap Generate above to create an AI summary." />
                  ) : (
                    reports.map((rp, idx) => (
                      <SectionListRow
                        key={rp.id}
                        isFirst={idx === 0}
                        icon="sparkles-outline"
                        iconBg={COLORS.indigoBg}
                        iconColor={COLORS.indigo}
                        title={rp.title || 'Clinical Summary'}
                        subtitle={stripEmojis(rp.summary || '')}
                        rightSlot={<StatusPill label={rp.reportType || 'summary'} tone="indigo" />}
                        onPress={() =>
                          setDetailItem({
                            title: rp.title || 'Clinical Summary',
                            badge: rp.reportType || 'summary',
                            body: stripEmojis(rp.summary || ''),
                            meta: formatDate(rp.createdAt),
                          })
                        }
                      />
                    ))
                  )}
                </View>
              )}

              {section === 'meds' && (
                <>
                  <SurfaceCard>
                    <Text style={styles.title}>Drug Interaction Safety Check</Text>
                    <Text style={styles.meta}>Screen your active prescriptions for potential drug clashes.</Text>
                    <ActionButton title="Run Safety Check" icon="shield-checkmark-outline" variant="tonal" size="md" onPress={handleCheckInteractions} loading={checkingIx} style={{ marginTop: 12 }} />
                    {interactionResult ? <View style={{ marginTop: 10 }}><BannerAlert message={interactionResult} tone="sky" /></View> : null}
                  </SurfaceCard>
                  <SectionGroup title="Active Schedules">
                    {reminders.length === 0 ? (
                      <EmptyView icon="medkit-outline" title="No medication reminders" />
                    ) : (
                      reminders.map((m, idx) => (
                        <SectionListRow
                          key={m.id}
                          isFirst={idx === 0}
                          icon="medkit-outline"
                          iconBg={COLORS.emeraldBg}
                          iconColor={COLORS.emerald}
                          title={m.medication}
                          subtitle={`${m.dosage} · ${formatEnum(m.frequency)}`}
                          rightSlot={<StatusPill label={m.isActive ? 'Active' : 'Paused'} tone={m.isActive ? 'emerald' : 'amber'} />}
                          showChevron={false}
                        />
                      ))
                    )}
                  </SectionGroup>
                </>
              )}

              {section === 'symptoms' && (
                <View style={[styles.insetCard, SHADOW.soft]}>
                  {symptoms.length === 0 ? (
                    <EmptyView icon="pulse-outline" title="No symptoms logged" subtitle="Tap + Log above to record symptoms for AI triage." />
                  ) : (
                    symptoms.map((s, idx) => (
                      <View key={s.id} style={[styles.insetBlock, idx > 0 && styles.insetBorder]}>
                        <View style={styles.rowBetween}>
                          <Text style={styles.title}>{(s.symptoms || []).map((x: string) => formatEnum(x)).join(', ')}</Text>
                          <StatusPill label={`Severity ${s.severity}/10`} tone={s.severity >= 7 ? 'rose' : 'amber'} raw />
                        </View>
                        {s.aiTriage ? <Text style={styles.body}>{stripEmojis(s.aiTriage)}</Text> : null}
                        <Text style={styles.meta}>Duration: {s.duration || '--'} · {formatDate(s.createdAt)}</Text>
                      </View>
                    ))
                  )}
                </View>
              )}
            </>
          )}
        </ScreenContainer>
      </ScrollView>

      <Modal visible={!!detailItem} transparent animationType="slide" onRequestClose={() => setDetailItem(null)}>
        <View style={styles.backdrop}>
          <View style={[styles.sheet, { maxHeight: '78%' }]}>
            <SheetHandle />
            <View style={styles.rowBetween}>
              <Text style={[styles.sheetTitle, { marginBottom: 0, flex: 1 }]} numberOfLines={2}>{detailItem?.title}</Text>
              {detailItem?.badge ? <StatusPill label={detailItem.badge} tone={statusTone(detailItem.badge)} /> : null}
            </View>
            <Text style={[styles.meta, { marginBottom: 12 }]}>{detailItem?.meta}</Text>
            <ScrollView style={{ marginBottom: 14 }} showsVerticalScrollIndicator={false}>
              <Text style={styles.detailBody}>{detailItem?.body}</Text>
            </ScrollView>
            <ActionButton title="Close" variant="tonal" size="md" onPress={() => setDetailItem(null)} />
          </View>
        </View>
      </Modal>

      <Modal visible={vitalModal} transparent animationType="slide" onRequestClose={() => setVitalModal(false)}>
        <View style={styles.backdrop}>
          <View style={styles.sheet}>
            <SheetHandle />
            <Text style={styles.sheetTitle}>Log Vital Signs</Text>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <FilledInput label="Systolic BP" value={sys} onChangeText={setSys} keyboardType="numeric" containerStyle={{ flex: 1 }} />
              <FilledInput label="Diastolic BP" value={dia} onChangeText={setDia} keyboardType="numeric" containerStyle={{ flex: 1 }} />
            </View>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <FilledInput label="Heart Rate (bpm)" value={hr} onChangeText={setHr} keyboardType="numeric" containerStyle={{ flex: 1 }} />
              <FilledInput label="Glucose (mg/dL)" value={glucose} onChangeText={setGlucose} keyboardType="numeric" containerStyle={{ flex: 1 }} />
            </View>
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 4 }}>
              <ActionButton title="Cancel" variant="outline" size="md" onPress={() => setVitalModal(false)} style={{ flex: 1 }} />
              <ActionButton title="Save Vitals" size="md" onPress={handleLogVital} loading={saving} style={{ flex: 1 }} />
            </View>
          </View>
        </View>
      </Modal>

      <Modal visible={symModal} transparent animationType="slide" onRequestClose={() => setSymModal(false)}>
        <View style={styles.backdrop}>
          <View style={styles.sheet}>
            <SheetHandle />
            <Text style={styles.sheetTitle}>Log Symptoms</Text>
            <FilledInput label="Symptoms (comma-separated)" value={symText} onChangeText={setSymText} placeholder="e.g. headache, fatigue" />
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <FilledInput label="Severity (1–10)" value={symSeverity} onChangeText={setSymSeverity} keyboardType="numeric" containerStyle={{ flex: 1 }} />
              <FilledInput label="Duration" value={symDuration} onChangeText={setSymDuration} placeholder="2 days" containerStyle={{ flex: 1 }} />
            </View>
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 4 }}>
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
  scroll: { paddingBottom: 32 },
  fabMini: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: COLORS.primary,
  },
  fabTxt: { color: '#FFFFFF', fontSize: 12.5, fontWeight: '800' },
  filterRow: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  miniFilter: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  miniFilterActive: { backgroundColor: COLORS.primarySoft, borderColor: COLORS.primary },
  miniFilterTxt: { fontSize: 12, fontWeight: '700', color: COLORS.muted },
  miniFilterTxtActive: { color: COLORS.primary },
  insetCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
  },
  insetRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 14 },
  insetBlock: { padding: 14 },
  insetBorder: { borderTopWidth: 1, borderTopColor: COLORS.divider },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  title: { fontSize: 14.5, fontWeight: '800', color: COLORS.ink, flexShrink: 1 },
  labVal: { fontSize: 16.5, fontWeight: '800', color: COLORS.primary, fontVariant: ['tabular-nums'] },
  unit: { fontSize: 11.5, fontWeight: '600', color: COLORS.muted },
  body: { fontSize: 13, color: COLORS.inkSecondary, lineHeight: 19, marginTop: 6 },
  meta: { fontSize: 11.5, color: COLORS.muted, marginTop: 4, fontWeight: '500' },
  dateBadge: { fontSize: 11.5, fontWeight: '700', color: COLORS.muted },
  vitalGrid: { flexDirection: 'row', gap: 6, marginTop: 10 },
  vitalBox: {
    flex: 1,
    backgroundColor: COLORS.surfaceSubtle,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingVertical: 8,
    paddingHorizontal: 4,
    alignItems: 'center',
  },
  vitalBoxLbl: { fontSize: 10.5, fontWeight: '700', color: COLORS.muted },
  vitalBoxVal: { fontSize: 12.5, fontWeight: '800', color: COLORS.ink, marginTop: 2, fontVariant: ['tabular-nums'] },
  backdrop: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.5)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: COLORS.surface, borderTopLeftRadius: 26, borderTopRightRadius: 26, padding: 20 },
  sheetTitle: { fontSize: 19, fontWeight: '800', color: COLORS.ink, marginBottom: 14 },
  detailBody: { fontSize: 14, color: COLORS.inkSecondary, lineHeight: 22 },
});
