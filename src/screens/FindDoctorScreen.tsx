import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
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
import { COLORS, SHADOW } from '../theme/theme';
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
  SheetHandle,
  StatusPill,
  SurfaceCard,
} from '../components/UI';
import { formatPKR } from '../utils/format';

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
const TIME_SLOTS = ['10:00 AM', '11:30 AM', '2:00 PM', '4:30 PM', '6:00 PM'];

function buildNextDates() {
  const out: { label: string; sub: string; isoDate: string }[] = [];
  for (let offset = 1; offset <= 5; offset++) {
    const d = new Date(Date.now() + offset * 86400000);
    const label = offset === 1 ? 'Tomorrow' : d.toLocaleDateString('en-US', { weekday: 'short' });
    const sub = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    out.push({ label, sub, isoDate: d.toISOString().slice(0, 10) });
  }
  return out;
}

export default function FindDoctorScreen() {
  const [selectedSymptoms, setSelectedSymptoms] = useState<string[]>(['chest pain', 'high blood pressure']);
  const [city, setCity] = useState('Karachi');
  const [maxFee, setMaxFee] = useState('5000');
  const [query, setQuery] = useState('');
  const [showFilters, setShowFilters] = useState(false);

  const [loading, setLoading] = useState(false);
  const [doctors, setDoctors] = useState<any[]>([]);
  const [recommendedSpecs, setRecommendedSpecs] = useState<string[]>([]);
  const [feedback, setFeedback] = useState<{ tone: 'emerald' | 'rose'; text: string } | null>(null);

  const [bookingDoc, setBookingDoc] = useState<any | null>(null);
  const [isVirtual, setIsVirtual] = useState(true);
  const [selectedDateIdx, setSelectedDateIdx] = useState(0);
  const [selectedSlot, setSelectedSlot] = useState(TIME_SLOTS[1]);
  const [reason, setReason] = useState('Specialist Consultation');
  const [bookingBusy, setBookingBusy] = useState(false);

  const dateChoices = useMemo(() => buildNextDates(), []);

  const runMatch = async () => {
    setLoading(true);
    setFeedback(null);
    try {
      const res = await cliniciansApi.match({
        symptoms: selectedSymptoms,
        location: city,
        maxFee: Number(maxFee) || 5000,
      });
      setDoctors(Array.isArray(res.data?.doctors) ? res.data.doctors : []);
      const rawSpecs = Array.isArray(res.data?.recommendedSpecialties) ? res.data.recommendedSpecialties : [];
      const specNames: string[] = rawSpecs
        .map((sp: any) => (typeof sp === 'string' ? sp : sp?.specialty || sp?.name || ''))
        .filter((x: string) => Boolean(x));
      setRecommendedSpecs(specNames);
      setShowFilters(false);
    } catch (err: any) {
      setFeedback({ tone: 'rose', text: err?.response?.data?.message || 'Could not load matched doctors.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    runMatch();
  }, []);

  const filteredDoctors = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return doctors;
    return doctors.filter((item) => {
      const c = item.clinician || item;
      const hay = `${c.fullName || ''} ${c.specialty || ''} ${c.facilityName || ''} ${c.city || ''}`.toLowerCase();
      return hay.includes(q);
    });
  }, [doctors, query]);

  const toggleSymptom = (s: string) => {
    setSelectedSymptoms((prev) => (prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s]));
  };

  const confirmBooking = async () => {
    if (!bookingDoc) return;
    setBookingBusy(true);
    try {
      const docId = bookingDoc.clinician?.id || bookingDoc.id;
      const chosenDate = dateChoices[selectedDateIdx]?.isoDate || new Date(Date.now() + 86400000).toISOString().slice(0, 10);
      const hourMap: Record<string, string> = {
        '10:00 AM': '10:00:00',
        '11:30 AM': '11:30:00',
        '2:00 PM': '14:00:00',
        '4:30 PM': '16:30:00',
        '6:00 PM': '18:00:00',
      };
      const scheduledAt = new Date(`${chosenDate}T${hourMap[selectedSlot] || '11:30:00'}Z`).toISOString();
      const res = await appointmentsApi.create({
        clinicianId: docId,
        scheduledAt,
        reason: reason.trim() || 'Specialist Consultation',
        isVirtual,
        symptoms: selectedSymptoms,
        patientLocation: city,
      });
      setBookingDoc(null);
      setFeedback({
        tone: 'emerald',
        text: `Appointment booked (${res.data?.bookingReference || 'Confirmed'}) for ${dateChoices[selectedDateIdx]?.sub} at ${selectedSlot} · ${formatPKR(res.data?.consultationFee)}`,
      });
    } catch (err: any) {
      setFeedback({ tone: 'rose', text: err?.response?.data?.message || 'Unable to book slot right now.' });
      setBookingDoc(null);
    } finally {
      setBookingBusy(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <ScreenContainer>
          <MobileHeader
            eyebrow="Smart Specialist Match"
            title="Find a Doctor"
            subtitle={`${city} · Up to ${formatPKR(Number(maxFee) || 5000)}`}
            right={
              <TouchableOpacity
                onPress={() => setShowFilters(!showFilters)}
                style={[styles.filterBtn, showFilters && styles.filterBtnActive]}
              >
                <Ionicons name="options-outline" size={17} color={showFilters ? '#FFFFFF' : COLORS.primary} />
                <Text style={[styles.filterBtnTxt, showFilters && { color: '#FFFFFF' }]}>Filters</Text>
              </TouchableOpacity>
            }
          />

          <SearchBar
            value={query}
            onChangeText={setQuery}
            placeholder="Search by doctor, specialty, or hospital..."
          />

          {feedback ? <BannerAlert tone={feedback.tone} message={feedback.text} /> : null}

          {showFilters && (
            <SurfaceCard>
              <Text style={styles.lbl}>Symptoms</Text>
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

              <ActionButton title="Apply Match Filters" icon="search" size="md" onPress={runMatch} loading={loading} />
            </SurfaceCard>
          )}

          {recommendedSpecs.length > 0 && (
            <View style={styles.recRow}>
              <Text style={styles.recTxt}>Recommended:</Text>
              {recommendedSpecs.map((sp) => (
                <StatusPill key={sp} label={sp} tone="teal" raw />
              ))}
            </View>
          )}

          <SectionTitle title={`Verified Specialists (${filteredDoctors.length})`} />

          {loading ? (
            <ActivityIndicator size="large" color={COLORS.primary} style={{ marginTop: 28 }} />
          ) : filteredDoctors.length === 0 ? (
            <SurfaceCard>
              <EmptyView
                icon="search-outline"
                title="No matching specialists"
                subtitle="Try clearing your search or expanding your budget in Filters."
              />
            </SurfaceCard>
          ) : (
            filteredDoctors.map((item) => {
              const c = item.clinician || item;
              const score = item.matchScore != null ? Math.round(item.matchScore) : 90;
              return (
                <SurfaceCard key={c.id}>
                  <View style={styles.docRow}>
                    <AvatarCircle name={c.fullName} size={48} tone="teal" />
                    <View style={{ flex: 1, marginLeft: 12 }}>
                      <View style={styles.nameRow}>
                        <Text style={styles.docName} numberOfLines={1}>{c.fullName}</Text>
                        <Ionicons name="checkmark-circle" size={15} color={COLORS.primary} />
                      </View>
                      <Text style={styles.docSpec} numberOfLines={1}>{c.specialty}</Text>
                      <Text style={styles.docHosp} numberOfLines={1}>{c.facilityName} · {c.city || city}</Text>
                    </View>
                    <StatusPill label={`${score}% Match`} tone="emerald" raw />
                  </View>

                  <View style={styles.metaRow}>
                    <View style={styles.ratingBadge}>
                      <Ionicons name="star" size={12} color={COLORS.amber} />
                      <Text style={styles.ratingTxt}>{c.rating?.toFixed?.(1) || '4.9'}</Text>
                    </View>
                    <Text style={styles.metaTxt}>{c.yearsExperience || 10} yrs exp</Text>
                    {item.distanceKm != null && (
                      <Text style={styles.metaTxt}>· {Number(item.distanceKm).toFixed(1)} km</Text>
                    )}
                    <Text style={styles.feeTxt}>{formatPKR(c.consultationFee)}</Text>
                  </View>

                  <ActionButton
                    title="Book Consultation"
                    icon="calendar-outline"
                    variant="primary"
                    size="md"
                    onPress={() => setBookingDoc(item)}
                    style={{ marginTop: 12 }}
                  />
                </SurfaceCard>
              );
            })
          )}
        </ScreenContainer>
      </ScrollView>

      {/* Complete Interactive Booking Bottom Sheet */}
      <Modal visible={!!bookingDoc} transparent animationType="slide" onRequestClose={() => setBookingDoc(null)}>
        <View style={styles.backdrop}>
          <View style={[styles.sheet, SHADOW.card]}>
            <SheetHandle />
            <Text style={styles.sheetTitle}>Schedule Consultation</Text>
            <View style={styles.sheetDocBox}>
              <AvatarCircle name={(bookingDoc?.clinician || bookingDoc)?.fullName || 'Doctor'} size={42} tone="teal" />
              <View style={{ flex: 1, marginLeft: 10 }}>
                <Text style={styles.sheetDoc} numberOfLines={1}>{(bookingDoc?.clinician || bookingDoc)?.fullName}</Text>
                <Text style={styles.sheetSub} numberOfLines={1}>
                  {(bookingDoc?.clinician || bookingDoc)?.specialty} · {formatPKR((bookingDoc?.clinician || bookingDoc)?.consultationFee)}
                </Text>
              </View>
            </View>

            <Text style={styles.lbl}>Visit Mode</Text>
            <View style={styles.segRow}>
              <TouchableOpacity onPress={() => setIsVirtual(true)} style={[styles.segPill, isVirtual && styles.segPillActive]}>
                <Ionicons name="videocam-outline" size={15} color={isVirtual ? COLORS.primary : COLORS.muted} />
                <Text style={[styles.segTxt, isVirtual && styles.segTxtActive]}>Video Call</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => setIsVirtual(false)} style={[styles.segPill, !isVirtual && styles.segPillActive]}>
                <Ionicons name="business-outline" size={15} color={!isVirtual ? COLORS.primary : COLORS.muted} />
                <Text style={[styles.segTxt, !isVirtual && styles.segTxtActive]}>In-Person</Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.lbl}>Select Date</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.dateRow}>
              {dateChoices.map((d, idx) => {
                const active = selectedDateIdx === idx;
                return (
                  <TouchableOpacity
                    key={d.isoDate}
                    onPress={() => setSelectedDateIdx(idx)}
                    style={[styles.dateChip, active && styles.dateChipActive]}
                  >
                    <Text style={[styles.dateTop, active && { color: '#FFFFFF' }]}>{d.label}</Text>
                    <Text style={[styles.dateBot, active && { color: 'rgba(255,255,255,0.9)' }]}>{d.sub}</Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            <Text style={styles.lbl}>Select Time Slot</Text>
            <View style={styles.slotWrap}>
              {TIME_SLOTS.map((slot) => {
                const active = selectedSlot === slot;
                return (
                  <TouchableOpacity
                    key={slot}
                    onPress={() => setSelectedSlot(slot)}
                    style={[styles.slotChip, active && styles.slotChipActive]}
                  >
                    <Text style={[styles.slotTxt, active && { color: '#FFFFFF' }]}>{slot}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <FilledInput label="Reason for Visit" value={reason} onChangeText={setReason} placeholder="Brief note for doctor" />

            <View style={{ flexDirection: 'row', gap: 10, marginTop: 2 }}>
              <ActionButton title="Cancel" variant="outline" size="md" onPress={() => setBookingDoc(null)} style={{ flex: 1 }} />
              <ActionButton title="Confirm Booking" size="md" onPress={confirmBooking} loading={bookingBusy} style={{ flex: 1.4 }} />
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
  filterBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.primarySoft,
    borderWidth: 1,
    borderColor: COLORS.primaryBorder,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
  },
  filterBtnActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  filterBtnTxt: { fontSize: 12.5, fontWeight: '700', color: COLORS.primary },
  lbl: { fontSize: 12, fontWeight: '700', color: COLORS.inkSecondary, marginBottom: 7 },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 7, marginBottom: 14 },
  chip: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  chipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  chipTxt: { fontSize: 12, fontWeight: '600', color: COLORS.inkSecondary },
  chipTxtActive: { color: '#FFFFFF' },
  segRow: { flexDirection: 'row', gap: 8, marginBottom: 14 },
  segPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 9,
    borderRadius: 11,
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  segPillActive: { backgroundColor: COLORS.primarySoft, borderColor: COLORS.primary },
  segTxt: { fontSize: 12.5, fontWeight: '700', color: COLORS.muted },
  segTxtActive: { color: COLORS.primary },
  recRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6, marginBottom: 8 },
  recTxt: { fontSize: 12, fontWeight: '700', color: COLORS.muted },
  docRow: { flexDirection: 'row', alignItems: 'flex-start' },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  docName: { fontSize: 15.5, fontWeight: '800', color: COLORS.ink, flexShrink: 1 },
  docSpec: { fontSize: 12.5, fontWeight: '700', color: COLORS.primary, marginTop: 1 },
  docHosp: { fontSize: 12, color: COLORS.muted, marginTop: 2 },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.divider,
  },
  ratingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: COLORS.amberBg,
    borderWidth: 1,
    borderColor: COLORS.amberBorder,
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: 999,
  },
  ratingTxt: { fontSize: 11.5, fontWeight: '800', color: COLORS.amber },
  metaTxt: { fontSize: 12, color: COLORS.muted, fontWeight: '600' },
  feeTxt: { marginLeft: 'auto', fontSize: 15, fontWeight: '800', color: COLORS.ink },
  backdrop: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.5)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: COLORS.surface, borderTopLeftRadius: 26, borderTopRightRadius: 26, padding: 20 },
  sheetTitle: { fontSize: 19, fontWeight: '800', color: COLORS.ink, marginBottom: 12 },
  sheetDocBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surfaceSubtle,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 11,
    marginBottom: 14,
  },
  sheetDoc: { fontSize: 14.5, fontWeight: '800', color: COLORS.ink },
  sheetSub: { fontSize: 12, color: COLORS.primary, fontWeight: '700', marginTop: 2 },
  dateRow: { gap: 8, paddingBottom: 12, paddingRight: 10 },
  dateChip: {
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    minWidth: 74,
  },
  dateChipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  dateTop: { fontSize: 11.5, fontWeight: '800', color: COLORS.ink },
  dateBot: { fontSize: 11, color: COLORS.muted, marginTop: 1 },
  slotWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 7, marginBottom: 14 },
  slotChip: {
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 10,
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  slotChipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  slotTxt: { fontSize: 12, fontWeight: '700', color: COLORS.inkSecondary },
});
