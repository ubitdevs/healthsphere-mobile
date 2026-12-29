import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { appointmentsApi, cliniciansApi } from '../api/endpoints';
import { COLORS } from '../theme/theme';
import { Badge, Card, EmptyState, PrimaryButton, ScreenContainer, SectionHeader } from '../components/UI';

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
  const [reason, setReason] = useState('Specialist Consultation via HealthSphere Mobile');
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
    setSelectedSymptoms((prev) =>
      prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s],
    );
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
        'Appointment Booked!',
        `Booking Ref: ${res.data?.bookingReference || 'Confirmed'}\nFee: PKR ${res.data?.consultationFee}\nPlatform Commission (15%): PKR ${res.data?.platformCommissionAmount}`,
      );
    } catch (err: any) {
      Alert.alert('Booking Failed', err?.response?.data?.message || 'Unable to book slot.');
    } finally {
      setBookingBusy(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <ScreenContainer>
          <Text style={styles.title}>Smart Doctor Matching</Text>
          <Text style={styles.subtitle}>
            Haversine geo-scoring + symptom triage across real Pakistani hospitals (AKUH, LNH, Shaukat Khanum, Shifa)
          </Text>

          <Card>
            <Text style={styles.label}>Select Symptoms</Text>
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

            <Text style={styles.label}>City</Text>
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

            <Text style={styles.label}>Max Budget (PKR)</Text>
            <TextInput
              value={maxFee}
              onChangeText={setMaxFee}
              keyboardType="numeric"
              style={styles.input}
              placeholder="5000"
            />

            <PrimaryButton title="Find Best Matched Specialists" onPress={runMatch} loading={loading} style={{ marginTop: 12 }} />
          </Card>

          {recommendedSpecs.length > 0 && (
            <View style={styles.recRow}>
              <Text style={styles.recLabel}>Recommended: </Text>
              {recommendedSpecs.map((sp) => (
                <Badge key={sp} label={sp} tone="teal" />
              ))}
            </View>
          )}

          <SectionHeader title={`Matched Specialists (${doctors.length})`} />
          {loading ? (
            <ActivityIndicator size="large" color={COLORS.primary} style={{ marginTop: 24 }} />
          ) : doctors.length === 0 ? (
            <Card><EmptyState title="No matches found" subtitle="Try increasing your budget or selecting another city." /></Card>
          ) : (
            doctors.map((item) => {
              const c = item.clinician || item;
              return (
                <Card key={c.id}>
                  <View style={styles.docTop}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.docName}>{c.fullName}</Text>
                      <Text style={styles.docSpec}>{c.specialty} • {c.facilityName}</Text>
                      <Text style={styles.docLoc}>
                        <Ionicons name="location-outline" size={12} color={COLORS.muted} /> {c.city || city}
                        {typeof item.distanceKm === 'number' ? ` (${item.distanceKm.toFixed(1)} km)` : ''}
                      </Text>
                    </View>
                    <View style={{ alignItems: 'flex-end', gap: 4 }}>
                      {item.matchScore != null && (
                        <Badge label={`${Math.round(item.matchScore)}% Match`} tone="green" />
                      )}
                      <Text style={styles.docFee}>PKR {c.consultationFee}</Text>
                    </View>
                  </View>
                  {c.bio ? <Text style={styles.docBio} numberOfLines={2}>{c.bio}</Text> : null}
                  <View style={styles.docFoot}>
                    <Text style={styles.docRating}>★ {c.rating?.toFixed?.(1) || '4.9'} • {c.yearsExperience || 10} yrs exp</Text>
                    <TouchableOpacity
                      onPress={() => setBookingDoc(item)}
                      style={styles.bookBtn}
                    >
                      <Text style={styles.bookBtnText}>Book Slot</Text>
                    </TouchableOpacity>
                  </View>
                </Card>
              );
            })
          )}
        </ScreenContainer>
      </ScrollView>

      {/* Booking Modal */}
      <Modal visible={!!bookingDoc} transparent animationType="slide" onRequestClose={() => setBookingDoc(null)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Confirm Consultation</Text>
            <Text style={styles.modalSub}>
              {(bookingDoc?.clinician || bookingDoc)?.fullName} — {(bookingDoc?.clinician || bookingDoc)?.facilityName}
            </Text>

            <View style={styles.modeRow}>
              <TouchableOpacity
                onPress={() => setIsVirtual(true)}
                style={[styles.cityBtn, isVirtual && styles.cityBtnActive]}
              >
                <Text style={[styles.cityText, isVirtual && styles.cityTextActive]}>Virtual (Jitsi)</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setIsVirtual(false)}
                style={[styles.cityBtn, !isVirtual && styles.cityBtnActive]}
              >
                <Text style={[styles.cityText, !isVirtual && styles.cityTextActive]}>In-Person</Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.label}>Reason for Visit</Text>
            <TextInput value={reason} onChangeText={setReason} style={styles.input} />

            <View style={styles.feeBox}>
              <Text style={styles.feeLine}>Consultation Fee: PKR {(bookingDoc?.clinician || bookingDoc)?.consultationFee || 0}</Text>
              <Text style={styles.feeSub}>Includes transparent 15% HealthSphere platform commission ledger</Text>
            </View>

            <View style={styles.modalBtns}>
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
  scroll: { paddingVertical: 14, paddingBottom: 32 },
  title: { fontSize: 22, fontWeight: '900', color: COLORS.ink },
  subtitle: { fontSize: 12.5, color: COLORS.muted, marginTop: 4, marginBottom: 14 },
  label: { fontSize: 12, fontWeight: '700', color: COLORS.inkSecondary, marginTop: 10, marginBottom: 6 },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { paddingHorizontal: 11, paddingVertical: 6, borderRadius: 999, backgroundColor: COLORS.surfaceAlt, borderWidth: 1, borderColor: COLORS.border },
  chipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  chipText: { fontSize: 12, color: COLORS.inkSecondary, fontWeight: '600' },
  chipTextActive: { color: '#FFFFFF' },
  cityRow: { flexDirection: 'row', gap: 8 },
  cityBtn: { flex: 1, paddingVertical: 9, borderRadius: 10, borderWidth: 1, borderColor: COLORS.border, alignItems: 'center', backgroundColor: COLORS.surfaceAlt },
  cityBtnActive: { backgroundColor: COLORS.primarySoft, borderColor: COLORS.primary },
  cityText: { fontSize: 12.5, fontWeight: '700', color: COLORS.inkSecondary },
  cityTextActive: { color: COLORS.primary },
  input: { borderWidth: 1, borderColor: COLORS.border, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14, color: COLORS.ink, backgroundColor: COLORS.surfaceAlt },
  recRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6, marginTop: 6 },
  recLabel: { fontSize: 12, fontWeight: '700', color: COLORS.inkSecondary },
  docTop: { flexDirection: 'row', justifyContent: 'space-between', gap: 10 },
  docName: { fontSize: 15.5, fontWeight: '800', color: COLORS.ink },
  docSpec: { fontSize: 12.5, color: COLORS.primary, fontWeight: '700', marginTop: 2 },
  docLoc: { fontSize: 11.5, color: COLORS.muted, marginTop: 3 },
  docFee: { fontSize: 14, fontWeight: '900', color: COLORS.ink },
  docBio: { fontSize: 12, color: COLORS.inkSecondary, marginTop: 8, lineHeight: 17 },
  docFoot: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 12, paddingTop: 10, borderTopWidth: 1, borderTopColor: COLORS.border },
  docRating: { fontSize: 12, fontWeight: '700', color: COLORS.warning },
  bookBtn: { backgroundColor: COLORS.primary, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10 },
  bookBtnText: { color: '#FFFFFF', fontSize: 12.5, fontWeight: '700' },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(15,23,42,0.55)', justifyContent: 'flex-end' },
  modalCard: { backgroundColor: COLORS.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20 },
  modalTitle: { fontSize: 18, fontWeight: '900', color: COLORS.ink },
  modalSub: { fontSize: 13, color: COLORS.primary, fontWeight: '600', marginTop: 4, marginBottom: 12 },
  modeRow: { flexDirection: 'row', gap: 8, marginBottom: 6 },
  feeBox: { backgroundColor: COLORS.primarySoft, borderRadius: 12, padding: 12, marginTop: 12 },
  feeLine: { fontSize: 14, fontWeight: '800', color: COLORS.primary },
  feeSub: { fontSize: 11, color: COLORS.inkSecondary, marginTop: 2 },
  modalBtns: { flexDirection: 'row', gap: 10, marginTop: 16 },
});
