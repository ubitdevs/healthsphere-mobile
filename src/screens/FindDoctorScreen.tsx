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
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { appointmentsApi, cliniciansApi } from '../api/endpoints';
import { COLORS, GRADIENTS, SHADOW } from '../theme/theme';
import { AvatarMedallion, Badge, Card, EmptyState, PrimaryButton, ProgressBar, ScreenContainer, SectionHeader } from '../components/UI';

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
        'Consultation Booked!',
        `Booking Ref: ${res.data?.bookingReference || 'Confirmed'}\nFee: PKR ${res.data?.consultationFee}\nPlatform (15%): PKR ${res.data?.platformCommissionAmount}`,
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
          <LinearGradient colors={GRADIENTS.hero} style={[styles.hero, SHADOW.elevated]}>
            <Text style={styles.eyebrow}>SMART GEO-MATCHING ENGINE</Text>
            <Text style={styles.title}>Find Your Best Specialist</Text>
            <Text style={styles.subtitle}>
              Verified consultants from AKUH, LNH, Shaukat Khanum &amp; Shifa ranked by symptoms &amp; distance
            </Text>
          </LinearGradient>

          <Card>
            <Text style={styles.label}>Select Symptoms</Text>
            <View style={styles.chipWrap}>
              {SYMPTOM_CHIPS.map((s) => {
                const active = selectedSymptoms.includes(s);
                return (
                  <TouchableOpacity key={s} onPress={() => toggleSymptom(s)} style={[styles.chip, active && styles.chipActive]}>
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>{s}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={styles.label}>City</Text>
            <View style={styles.cityRow}>
              {CITIES.map((c) => (
                <TouchableOpacity key={c} onPress={() => setCity(c)} style={[styles.cityBtn, city === c && styles.cityBtnActive]}>
                  <Text style={[styles.cityText, city === c && styles.cityTextActive]}>{c}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.label}>Max Budget (PKR)</Text>
            <TextInput value={maxFee} onChangeText={setMaxFee} keyboardType="numeric" style={styles.input} placeholder="5000" />

            <PrimaryButton title="Match Best Doctors" icon="search" onPress={runMatch} loading={loading} style={{ marginTop: 14 }} />
          </Card>

          {recommendedSpecs.length > 0 && (
            <View style={styles.recRow}>
              <Text style={styles.recLabel}>AI Triage Specialty:</Text>
              {recommendedSpecs.map((sp) => <Badge key={sp} label={sp} tone="teal" />)}
            </View>
          )}

          <SectionHeader title={`Top Ranked Specialists (${doctors.length})`} />
          {loading ? (
            <ActivityIndicator size="large" color={COLORS.primary} style={{ marginTop: 24 }} />
          ) : doctors.length === 0 ? (
            <Card><EmptyState title="No matches found" subtitle="Try increasing your budget or selecting another city." /></Card>
          ) : (
            doctors.map((item) => {
              const c = item.clinician || item;
              const score = item.matchScore != null ? Math.round(item.matchScore) : 90;
              return (
                <Card key={c.id}>
                  <View style={styles.docTop}>
                    <AvatarMedallion name={c.fullName} size={48} tone="teal" />
                    <View style={{ flex: 1, marginLeft: 12 }}>
                      <Text style={styles.docName}>{c.fullName}</Text>
                      <Text style={styles.docSpec}>{c.specialty}</Text>
                      <Text style={styles.docHosp} numberOfLines={1}>
                        <Ionicons name="business-outline" size={11} color={COLORS.muted} /> {c.facilityName}
                      </Text>
                    </View>
                    <View style={{ alignItems: 'flex-end' }}>
                      <Badge label={`${score}% Match`} tone="green" />
                      <Text style={styles.docFee}>PKR {c.consultationFee}</Text>
                    </View>
                  </View>

                  <View style={{ marginTop: 10 }}>
                    <ProgressBar progress={score / 100} color={COLORS.primaryBright} height={4} />
                  </View>

                  {c.bio ? <Text style={styles.docBio} numberOfLines={2}>{c.bio}</Text> : null}

                  <View style={styles.docFoot}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                      <Text style={styles.docRating}>★ {c.rating?.toFixed?.(1) || '4.9'}</Text>
                      <Text style={styles.docExp}>{c.yearsExperience || 10} yrs exp • {c.city || city}</Text>
                    </View>
                    <TouchableOpacity onPress={() => setBookingDoc(item)} style={styles.bookBtn}>
                      <Text style={styles.bookBtnText}>Book Now</Text>
                    </TouchableOpacity>
                  </View>
                </Card>
              );
            })
          )}
        </ScreenContainer>
      </ScrollView>

      <Modal visible={!!bookingDoc} transparent animationType="slide" onRequestClose={() => setBookingDoc(null)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.sheetHandle} />
            <Text style={styles.modalTitle}>Book Specialist Consultation</Text>
            <Text style={styles.modalSub}>
              {(bookingDoc?.clinician || bookingDoc)?.fullName} • {(bookingDoc?.clinician || bookingDoc)?.facilityName}
            </Text>
            <View style={styles.modeRow}>
              <TouchableOpacity onPress={() => setIsVirtual(true)} style={[styles.cityBtn, isVirtual && styles.cityBtnActive]}>
                <Text style={[styles.cityText, isVirtual && styles.cityTextActive]}>Virtual (Jitsi)</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => setIsVirtual(false)} style={[styles.cityBtn, !isVirtual && styles.cityBtnActive]}>
                <Text style={[styles.cityText, !isVirtual && styles.cityTextActive]}>In-Person</Text>
              </TouchableOpacity>
            </View>
            <Text style={styles.label}>Reason for Consultation</Text>
            <TextInput value={reason} onChangeText={setReason} style={styles.input} />
            <View style={styles.feeBox}>
              <Text style={styles.feeLine}>Total Fee: PKR {(bookingDoc?.clinician || bookingDoc)?.consultationFee || 0}</Text>
              <Text style={styles.feeSub}>Includes transparent 15% HealthSphere commission ledger</Text>
            </View>
            <View style={styles.modalBtns}>
              <PrimaryButton title="Cancel" variant="secondary" onPress={() => setBookingDoc(null)} style={{ flex: 1 }} />
              <PrimaryButton title="Confirm Booking" icon="checkmark-circle" onPress={confirmBooking} loading={bookingBusy} style={{ flex: 1 }} />
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  scroll: { paddingVertical: 12, paddingBottom: 24 },
  hero: { borderRadius: 24, padding: 20, marginBottom: 14 },
  eyebrow: { fontSize: 10, fontWeight: '800', color: COLORS.accent, letterSpacing: 1.2 },
  title: { fontSize: 22, fontWeight: '900', color: '#FFFFFF', marginTop: 4 },
  subtitle: { fontSize: 12, color: COLORS.primaryLight, marginTop: 4, lineHeight: 17 },
  label: { fontSize: 12, fontWeight: '700', color: COLORS.inkSecondary, marginTop: 10, marginBottom: 6 },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  chip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999, backgroundColor: COLORS.surfaceAlt, borderWidth: 1, borderColor: COLORS.border },
  chipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  chipText: { fontSize: 12, color: COLORS.inkSecondary, fontWeight: '700' },
  chipTextActive: { color: '#FFFFFF' },
  cityRow: { flexDirection: 'row', gap: 8 },
  cityBtn: { flex: 1, paddingVertical: 10, borderRadius: 12, borderWidth: 1.2, borderColor: COLORS.border, alignItems: 'center', backgroundColor: COLORS.surfaceAlt },
  cityBtnActive: { backgroundColor: COLORS.primarySoft, borderColor: COLORS.primary },
  cityText: { fontSize: 12.5, fontWeight: '700', color: COLORS.inkSecondary },
  cityTextActive: { color: COLORS.primary, fontWeight: '800' },
  input: { borderWidth: 1.2, borderColor: COLORS.border, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 11, fontSize: 14, color: COLORS.ink, backgroundColor: COLORS.surfaceAlt },
  recRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6, marginTop: 4 },
  recLabel: { fontSize: 12, fontWeight: '700', color: COLORS.inkSecondary },
  docTop: { flexDirection: 'row', alignItems: 'center' },
  docName: { fontSize: 15.5, fontWeight: '900', color: COLORS.ink },
  docSpec: { fontSize: 12.5, color: COLORS.primary, fontWeight: '700', marginTop: 1 },
  docHosp: { fontSize: 11.5, color: COLORS.muted, marginTop: 2 },
  docFee: { fontSize: 14.5, fontWeight: '900', color: COLORS.ink, marginTop: 5 },
  docBio: { fontSize: 12, color: COLORS.inkSecondary, marginTop: 8, lineHeight: 17 },
  docFoot: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 12, paddingTop: 10, borderTopWidth: 1, borderTopColor: COLORS.borderLight },
  docRating: { fontSize: 12.5, fontWeight: '800', color: COLORS.warning },
  docExp: { fontSize: 11.5, color: COLORS.muted, fontWeight: '600' },
  bookBtn: { backgroundColor: COLORS.primary, paddingHorizontal: 16, paddingVertical: 9, borderRadius: 12 },
  bookBtnText: { color: '#FFFFFF', fontSize: 12.5, fontWeight: '800' },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(3,29,29,0.62)', justifyContent: 'flex-end' },
  modalCard: { backgroundColor: COLORS.surface, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 22 },
  sheetHandle: { width: 42, height: 4, borderRadius: 2, backgroundColor: COLORS.border, alignSelf: 'center', marginBottom: 14 },
  modalTitle: { fontSize: 19, fontWeight: '900', color: COLORS.ink },
  modalSub: { fontSize: 13, color: COLORS.primary, fontWeight: '700', marginTop: 4, marginBottom: 14 },
  modeRow: { flexDirection: 'row', gap: 8, marginBottom: 8 },
  feeBox: { backgroundColor: COLORS.primarySoft, borderRadius: 14, padding: 13, marginTop: 14, borderWidth: 1, borderColor: '#99F6E4' },
  feeLine: { fontSize: 14.5, fontWeight: '900', color: COLORS.primary },
  feeSub: { fontSize: 11, color: COLORS.inkSecondary, marginTop: 3 },
  modalBtns: { flexDirection: 'row', gap: 10, marginTop: 16 },
});
