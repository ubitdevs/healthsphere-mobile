import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { appointmentsApi, cliniciansApi } from '../api/endpoints';
import { COLORS } from '../theme/theme';
import {
  ActionButton,
  AvatarCircle,
  EmptyView,
  FilledInput,
  MobileHeader,
  ProgressBar,
  ScreenContainer,
  SectionTitle,
  SheetHandle,
  StatusPill,
  SurfaceCard,
} from '../components/UI';

const SYMPTOM_CHIPS = [
  'chest pain',
  'high blood pressure',
  'high blood sugar',
  'migraine',
  'shortness of breath',
  'acid reflux',
  'rash',
  'blurred vision',
];
const CITIES = ['Karachi', 'Lahore', 'Islamabad'];

export default function FindDoctorScreen() {
  const [selectedSymptoms, setSelectedSymptoms] = useState<string[]>(['chest pain', 'high blood pressure']);
  const [city, setCity] = useState('Karachi');
  const [maxFee, setMaxFee] = useState('5000');
  const [loading, setLoading] = useState(false);
  const [doctors, setDoctors] = useState<any[]>([]);
  const [recommendedSpecs, setRecommendedSpecs] = useState<string[]>([]);
  const [bookingDoc, setBookingDoc] = useState<any | null>(null);
  const [isVirtual, setIsVirtual] = useState(true);
  const [reason, setReason] = useState('Specialist Consultation');
  const [bookingBusy, setBookingBusy] = useState(false);

  const runMatch = async () => {
    setLoading(true);
    try {
      const res = await cliniciansApi.match({
        symptoms: selectedSymptoms,
        location: city,
        maxFee: Number(maxFee) || 5000,
      });
      setDoctors(res.data?.doctors || []);
      setRecommendedSpecs(res.data?.recommendedSpecialties || []);
    } catch (err: any) {
      Alert.alert('Matching Error', err?.response?.data?.message || 'Could not load doctors.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    runMatch();
  }, []);

  const toggleSymptom = (s: string) => {
    setSelectedSymptoms((prev) => (prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s]));
  };

  const confirmBooking = async () => {
    if (!bookingDoc) return;
    setBookingBusy(true);
    try {
      const docId = bookingDoc.clinician?.id || bookingDoc.id;
      const scheduledAt = new Date(Date.now() + 3 * 86400000).toISOString();
      const res = await appointmentsApi.create({
        clinicianId: docId,
        scheduledAt,
        reason,
        isVirtual,
        symptoms: selectedSymptoms,
        patientLocation: city,
      });
      setBookingDoc(null);
      Alert.alert(
        'Appointment Confirmed',
        `Reference: ${res.data?.bookingReference || 'Confirmed'}\nFee: PKR ${res.data?.consultationFee}`,
      );
    } catch (err: any) {
      Alert.alert('Booking Failed', err?.response?.data?.message || 'Unable to book slot.');
    } finally {
      setBookingBusy(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <ScreenContainer>
          <MobileHeader
            eyebrow="Smart Match"
            title="Find a Doctor"
            subtitle="Verified specialists matched by symptoms, distance & budget"
          />

          <SurfaceCard>
            <Text style={styles.lbl}>What brings you in?</Text>
            <View style={styles.chipWrap}>
              {SYMPTOM_CHIPS.map((s) => {
                const active = selectedSymptoms.includes(s);
                return (
                  <TouchableOpacity
                    key={s}
                    onPress={() => toggleSymptom(s)}
                    style={[styles.chip, active && styles.chipActive]}
                  >
                    <Text style={[styles.chipTxt, active && styles.chipTxtActive]}>{s}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={styles.lbl}>City</Text>
            <View style={styles.segRow}>
              {CITIES.map((c) => (
                <TouchableOpacity
                  key={c}
                  onPress={() => setCity(c)}
                  style={[styles.segPill, city === c && styles.segPillActive]}
                >
                  <Text style={[styles.segTxt, city === c && styles.segTxtActive]}>{c}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <FilledInput
              label="Max Budget (PKR)"
              icon="wallet-outline"
              value={maxFee}
              onChangeText={setMaxFee}
              keyboardType="numeric"
              placeholder="5000"
            />

            <ActionButton title="Find Best Specialists" icon="search" onPress={runMatch} loading={loading} />
          </SurfaceCard>

          {recommendedSpecs.length > 0 && (
            <View style={styles.recRow}>
              <Text style={styles.recTxt}>Suggested:</Text>
              {recommendedSpecs.map((sp) => (
                <StatusPill key={sp} label={sp} tone="teal" />
              ))}
            </View>
          )}

          <SectionTitle title={`Top Specialists (${doctors.length})`} />
          {loading ? (
            <ActivityIndicator size="large" color={COLORS.primary} style={{ marginTop: 28 }} />
          ) : doctors.length === 0 ? (
            <SurfaceCard>
              <EmptyView icon="search-outline" title="No matches found" subtitle="Try adjusting your budget or switching cities." />
            </SurfaceCard>
          ) : (
            doctors.map((item) => {
              const c = item.clinician || item;
              const score = item.matchScore != null ? Math.round(item.matchScore) : 90;
              return (
                <SurfaceCard key={c.id}>
                  <View style={styles.docRow}>
                    <AvatarCircle name={c.fullName} size={50} tone="teal" />
                    <View style={{ flex: 1, marginLeft: 12 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                        <Text style={styles.docName} numberOfLines={1}>{c.fullName}</Text>
                        <Ionicons name="checkmark-circle" size={15} color={COLORS.primary} />
                      </View>
                      <Text style={styles.docSpec}>{c.specialty}</Text>
                      <Text style={styles.docHosp} numberOfLines={1}>{c.facilityName} · {c.city || city}</Text>
                    </View>
                  </View>

                  <View style={styles.scoreRow}>
                    <View style={{ flex: 1 }}>
                      <ProgressBar progress={score / 100} color={COLORS.primary} height={6} />
                    </View>
                    <Text style={styles.scoreTxt}>{score}% match</Text>
                  </View>

                  <View style={styles.metaRow}>
                    <View style={styles.ratingBadge}>
                      <Ionicons name="star" size={13} color={COLORS.amber} />
                      <Text style={styles.ratingTxt}>{c.rating?.toFixed?.(1) || '4.9'}</Text>
                    </View>
                    <Text style={styles.metaTxt}>{c.yearsExperience || 10} yrs</Text>
                    {item.distanceKm != null && (
                      <Text style={styles.metaTxt}>· {Number(item.distanceKm).toFixed(1)} km</Text>
                    )}
                    <Text style={styles.feeTxt}>PKR {c.consultationFee}</Text>
                  </View>

                  <ActionButton
                    title="Book Appointment"
                    variant="tonal"
                    size="md"
                    onPress={() => setBookingDoc(item)}
                    style={{ marginTop: 14 }}
                  />
                </SurfaceCard>
              );
            })
          )}
        </ScreenContainer>
      </ScrollView>

      {/* Modern Drag-Handle Bottom Sheet */}
      <Modal visible={!!bookingDoc} transparent animationType="slide" onRequestClose={() => setBookingDoc(null)}>
        <View style={styles.backdrop}>
          <View style={styles.sheet}>
            <SheetHandle />
            <Text style={styles.sheetTitle}>Book Consultation</Text>
            <Text style={styles.sheetDoc}>{(bookingDoc?.clinician || bookingDoc)?.fullName}</Text>
            <Text style={styles.sheetSub}>
              {(bookingDoc?.clinician || bookingDoc)?.specialty} · PKR {(bookingDoc?.clinician || bookingDoc)?.consultationFee}
            </Text>

            <Text style={[styles.lbl, { marginTop: 16 }]}>Visit Type</Text>
            <View style={styles.segRow}>
              <TouchableOpacity onPress={() => setIsVirtual(true)} style={[styles.segPill, isVirtual && styles.segPillActive]}>
                <Text style={[styles.segTxt, isVirtual && styles.segTxtActive]}>Video Call</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => setIsVirtual(false)} style={[styles.segPill, !isVirtual && styles.segPillActive]}>
                <Text style={[styles.segTxt, !isVirtual && styles.segTxtActive]}>In-Person</Text>
              </TouchableOpacity>
            </View>

            <FilledInput label="Reason for visit" value={reason} onChangeText={setReason} placeholder="Brief note for doctor" />

            <View style={{ flexDirection: 'row', gap: 10, marginTop: 4 }}>
              <ActionButton title="Cancel" variant="outline" size="md" onPress={() => setBookingDoc(null)} style={{ flex: 1 }} />
              <ActionButton title="Confirm" size="md" onPress={confirmBooking} loading={bookingBusy} style={{ flex: 1 }} />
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
  lbl: { fontSize: 12.5, fontWeight: '700', color: COLORS.inkSecondary, marginBottom: 8 },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 },
  chip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999, backgroundColor: COLORS.surfaceInput },
  chipActive: { backgroundColor: COLORS.primary },
  chipTxt: { fontSize: 12.5, fontWeight: '600', color: COLORS.inkSecondary },
  chipTxtActive: { color: '#FFFFFF' },
  segRow: { flexDirection: 'row', gap: 8, marginBottom: 16 },
  segPill: { flex: 1, paddingVertical: 10, borderRadius: 12, backgroundColor: COLORS.surfaceInput, alignItems: 'center' },
  segPillActive: { backgroundColor: COLORS.primarySoft },
  segTxt: { fontSize: 13, fontWeight: '700', color: COLORS.muted },
  segTxtActive: { color: COLORS.primary },
  recRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6, marginBottom: 8 },
  recTxt: { fontSize: 12.5, fontWeight: '700', color: COLORS.muted },
  docRow: { flexDirection: 'row', alignItems: 'center' },
  docName: { fontSize: 16, fontWeight: '800', color: COLORS.ink, flexShrink: 1 },
  docSpec: { fontSize: 13, fontWeight: '700', color: COLORS.primary, marginTop: 1 },
  docHosp: { fontSize: 12.5, color: COLORS.muted, marginTop: 2 },
  scoreRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 12 },
  scoreTxt: { fontSize: 12, fontWeight: '800', color: COLORS.primary },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 12 },
  ratingBadge: { flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: COLORS.amberBg, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 },
  ratingTxt: { fontSize: 12, fontWeight: '800', color: COLORS.amber },
  metaTxt: { fontSize: 12.5, color: COLORS.muted, fontWeight: '600' },
  feeTxt: { marginLeft: 'auto', fontSize: 15, fontWeight: '800', color: COLORS.ink },
  backdrop: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.45)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: COLORS.surface, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 22 },
  sheetTitle: { fontSize: 20, fontWeight: '800', color: COLORS.ink },
  sheetDoc: { fontSize: 15, fontWeight: '700', color: COLORS.primary, marginTop: 4 },
  sheetSub: { fontSize: 13, color: COLORS.muted, marginTop: 2 },
});
