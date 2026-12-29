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
  AvatarMedallion,
  Badge,
  Card,
  EmptyState,
  InputField,
  PageHero,
  PrimaryButton,
  ProgressBar,
  ScreenContainer,
  SectionHeader,
  TopBar,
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
  const [reason, setReason] = useState('Specialist Consultation via HealthSphere');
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
      Alert.alert('Matching Error', err?.response?.data?.message || 'Could not fetch matched doctors.');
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
        'Consultation Booked',
        `Reference: ${res.data?.bookingReference || 'Confirmed'}\nFee: PKR ${res.data?.consultationFee}\nPlatform (15%): PKR ${res.data?.platformCommissionAmount}`,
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
          <TopBar roleLabel="Smart Match" />

          <PageHero
            title="Find a Specialist"
            subtitle="Match with verified Pakistani consultants from AKUH, LNH, Shaukat Khanum & Shifa by symptoms, distance, and budget."
          />

          <Card>
            <Text style={styles.fieldLabel}>Select Symptoms</Text>
            <View style={styles.chipWrap}>
              {SYMPTOM_CHIPS.map((s) => {
                const active = selectedSymptoms.includes(s);
                return (
                  <TouchableOpacity
                    key={s}
                    onPress={() => toggleSymptom(s)}
                    style={[styles.chip, active && styles.chipActive]}
                  >
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>{s}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={styles.fieldLabel}>City</Text>
            <View style={styles.cityRow}>
              {CITIES.map((c) => (
                <TouchableOpacity
                  key={c}
                  onPress={() => setCity(c)}
                  style={[styles.cityBtn, city === c && styles.cityBtnActive]}
                >
                  <Text style={[styles.cityText, city === c && styles.cityTextActive]}>{c}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <InputField
              label="Maximum Consultation Fee (PKR)"
              icon="cash-outline"
              value={maxFee}
              onChangeText={setMaxFee}
              keyboardType="numeric"
              placeholder="5000"
            />

            <PrimaryButton title="Find Best Matches" icon="search-outline" onPress={runMatch} loading={loading} />
          </Card>

          {recommendedSpecs.length > 0 && (
            <View style={styles.recRow}>
              <Text style={styles.recLabel}>Recommended Specialty:</Text>
              {recommendedSpecs.map((sp) => (
                <Badge key={sp} label={sp} tone="teal" />
              ))}
            </View>
          )}

          <SectionHeader title={`Matched Specialists (${doctors.length})`} />
          {loading ? (
            <ActivityIndicator size="large" color={COLORS.primary} style={{ marginTop: 24 }} />
          ) : doctors.length === 0 ? (
            <Card>
              <EmptyState title="No matches found" subtitle="Try increasing your budget or selecting another city." icon="search-outline" />
            </Card>
          ) : (
            doctors.map((item) => {
              const c = item.clinician || item;
              const score = item.matchScore != null ? Math.round(item.matchScore) : 90;
              return (
                <Card key={c.id}>
                  <View style={styles.docTop}>
                    <AvatarMedallion name={c.fullName} size={44} tone="teal" />
                    <View style={{ flex: 1, marginLeft: 12 }}>
                      <Text style={styles.docName}>{c.fullName}</Text>
                      <Text style={styles.docSpec}>{c.specialty}</Text>
                      <Text style={styles.docHosp} numberOfLines={1}>
                        {c.facilityName} · {c.city || city}
                      </Text>
                    </View>
                    <Badge label={`${score}% Match`} tone="green" />
                  </View>

                  <View style={{ marginTop: 10 }}>
                    <ProgressBar progress={score / 100} color={COLORS.primary} height={5} />
                  </View>

                  <View style={styles.metaRow}>
                    <View style={styles.metaItem}>
                      <Ionicons name="star" size={13} color={COLORS.warning} />
                      <Text style={styles.metaTxt}>{c.rating?.toFixed?.(1) || '4.9'}</Text>
                    </View>
                    <Text style={styles.metaDot}>·</Text>
                    <Text style={styles.metaTxt}>{c.yearsExperience || 10} yrs exp</Text>
                    {item.distanceKm != null && (
                      <>
                        <Text style={styles.metaDot}>·</Text>
                        <Text style={styles.metaTxt}>{Number(item.distanceKm).toFixed(1)} km</Text>
                      </>
                    )}
                    <Text style={styles.feeTxt}>PKR {c.consultationFee}</Text>
                  </View>

                  <PrimaryButton
                    title="Book Consultation"
                    icon="calendar-outline"
                    size="sm"
                    onPress={() => setBookingDoc(item)}
                    style={{ marginTop: 12 }}
                  />
                </Card>
              );
            })
          )}
        </ScreenContainer>
      </ScrollView>

      {/* Clean Bottom-Sheet Booking Modal */}
      <Modal visible={!!bookingDoc} transparent animationType="slide" onRequestClose={() => setBookingDoc(null)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Confirm Consultation</Text>
              <TouchableOpacity onPress={() => setBookingDoc(null)}>
                <Ionicons name="close" size={22} color={COLORS.muted} />
              </TouchableOpacity>
            </View>

            <Text style={styles.modalDoc}>
              {(bookingDoc?.clinician || bookingDoc)?.fullName} — {(bookingDoc?.clinician || bookingDoc)?.specialty}
            </Text>
            <Text style={styles.modalFee}>
              {(bookingDoc?.clinician || bookingDoc)?.facilityName} · PKR {(bookingDoc?.clinician || bookingDoc)?.consultationFee}
            </Text>

            <Text style={[styles.fieldLabel, { marginTop: 14 }]}>Consultation Mode</Text>
            <View style={styles.cityRow}>
              <TouchableOpacity onPress={() => setIsVirtual(true)} style={[styles.cityBtn, isVirtual && styles.cityBtnActive]}>
                <Text style={[styles.cityText, isVirtual && styles.cityTextActive]}>Virtual (Jitsi)</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => setIsVirtual(false)} style={[styles.cityBtn, !isVirtual && styles.cityBtnActive]}>
                <Text style={[styles.cityText, !isVirtual && styles.cityTextActive]}>In-Person</Text>
              </TouchableOpacity>
            </View>

            <InputField label="Reason for Visit" value={reason} onChangeText={setReason} placeholder="Brief clinical reason" />

            <View style={{ flexDirection: 'row', gap: 10, marginTop: 4 }}>
              <PrimaryButton title="Cancel" variant="secondary" onPress={() => setBookingDoc(null)} style={{ flex: 1 }} />
              <PrimaryButton title="Confirm Booking" onPress={confirmBooking} loading={bookingBusy} style={{ flex: 1 }} />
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
  fieldLabel: { fontSize: 12.5, fontWeight: '600', color: COLORS.inkSecondary, marginBottom: 7 },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 7, marginBottom: 14 },
  chip: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.borderInput,
    backgroundColor: COLORS.surfaceAlt,
  },
  chipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  chipText: { fontSize: 12, fontWeight: '600', color: COLORS.inkSecondary },
  chipTextActive: { color: '#FFFFFF' },
  cityRow: { flexDirection: 'row', gap: 8, marginBottom: 14 },
  cityBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.borderInput,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
  },
  cityBtnActive: { backgroundColor: COLORS.primarySoft, borderColor: COLORS.primary },
  cityText: { fontSize: 12.5, fontWeight: '600', color: COLORS.muted },
  cityTextActive: { color: COLORS.primary, fontWeight: '700' },
  recRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6, marginBottom: 8 },
  recLabel: { fontSize: 12, fontWeight: '600', color: COLORS.inkSecondary },
  docTop: { flexDirection: 'row', alignItems: 'center' },
  docName: { fontSize: 15, fontWeight: '700', color: COLORS.ink },
  docSpec: { fontSize: 12.5, fontWeight: '600', color: COLORS.primary, marginTop: 1 },
  docHosp: { fontSize: 12, color: COLORS.muted, marginTop: 2 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 10 },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  metaTxt: { fontSize: 12, color: COLORS.inkSecondary, fontWeight: '500' },
  metaDot: { color: COLORS.placeholder },
  feeTxt: { marginLeft: 'auto', fontSize: 13.5, fontWeight: '700', color: COLORS.ink },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.45)', justifyContent: 'flex-end' },
  modalCard: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    borderTopWidth: 1,
    borderColor: COLORS.border,
  },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  modalTitle: { fontSize: 17, fontWeight: '700', color: COLORS.ink },
  modalDoc: { fontSize: 14, fontWeight: '600', color: COLORS.primary },
  modalFee: { fontSize: 12.5, color: COLORS.muted, marginTop: 2 },
});
