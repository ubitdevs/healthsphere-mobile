import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { aiApi } from '../api/endpoints';
import { useAuth } from '../contexts/AuthContext';
import { COLORS, SHADOW } from '../theme/theme';
import { MobileHeader, ScreenContainer, SurfaceCard } from '../components/UI';

const ROLE_CONFIG = {
  patient: {
    eyebrow: 'Bilingual English & Urdu',
    title: 'AI Health Assistant',
    greeting:
      'Assalam-o-Alaikum! Ask me about your lab trends, medications, or symptoms in English or Urdu.',
    placeholder: 'Ask in English or Urdu...',
    prompts: [
      { icon: 'flask-outline' as const, text: 'Summarize my latest lab trends' },
      { icon: 'medkit-outline' as const, text: 'Kya main Metformin khane ke baad loon?' },
      { icon: 'heart-outline' as const, text: 'Practical tips to lower my blood pressure' },
    ],
  },
  clinician: {
    eyebrow: 'Clinical Decision Copilot',
    title: 'Clinician AI Copilot',
    greeting:
      'Clinical AI Copilot ready. Ask for differential diagnoses, drug-drug interaction checks, or guideline summaries.',
    placeholder: 'Ask a clinical question or drug check...',
    prompts: [
      { icon: 'shield-checkmark-outline' as const, text: 'Check drug interaction between Warfarin and Aspirin' },
      { icon: 'document-text-outline' as const, text: 'Summarize ESC guidelines for Stage 2 Hypertension' },
      { icon: 'medkit-outline' as const, text: 'Draft a follow-up care plan for elevated HbA1c (7.4%)' },
    ],
  },
  admin: {
    eyebrow: 'Operations Intelligence',
    title: 'Admin AI Assistant',
    greeting:
      'Operations Assistant ready. Ask about platform governance, clinician onboarding, or commission ledger policies.',
    placeholder: 'Ask about platform operations...',
    prompts: [
      { icon: 'stats-chart-outline' as const, text: 'Summarize best practices for 15% commission ledger governance' },
      { icon: 'business-outline' as const, text: 'Checklist for onboarding a new partner hospital in Karachi' },
      { icon: 'shield-checkmark-outline' as const, text: 'Key compliance controls for patient data consent' },
    ],
  },
};

export default function AIChatScreen() {
  const { user } = useAuth();
  const roleKey = user?.role === 'clinician' ? 'clinician' : user?.role === 'admin' ? 'admin' : 'patient';
  const cfg = ROLE_CONFIG[roleKey];

  const [sessionId, setSessionId] = useState<string | undefined>(undefined);
  const [messages, setMessages] = useState<{ id: string; role: string; content: string }[]>([
    { id: 'welcome', role: 'assistant', content: cfg.greeting },
  ]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const scrollRef = useRef<ScrollView>(null);

  useEffect(() => {
    setMessages([{ id: 'welcome', role: 'assistant', content: cfg.greeting }]);
    aiApi
      .sessions()
      .then(async (res) => {
        const list = Array.isArray(res.data) ? res.data : res.data?.data || [];
        if (list.length > 0) {
          setSessionId(list[0].id);
          const m = await aiApi.messages(list[0].id);
          const mList = Array.isArray(m.data) ? m.data : m.data?.data || [];
          if (mList.length > 0) setMessages(mList);
        }
      })
      .catch(() => {});
  }, [cfg.greeting]);

  const sendMessage = async (textOverride?: string) => {
    const text = (textOverride ?? input).trim();
    if (!text || sending) return;
    setInput('');
    setMessages((prev) => [...prev, { id: `u-${Date.now()}`, role: 'user', content: text }]);
    setSending(true);
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 80);

    try {
      const res = await aiApi.chat({ message: text, sessionId });
      if (res.data?.sessionId) setSessionId(res.data.sessionId);
      const reply = res.data?.reply || res.data?.message || res.data?.response || 'Response received.';
      setMessages((prev) => [...prev, { id: `a-${Date.now()}`, role: 'assistant', content: String(reply) }]);
    } catch {
      setMessages((prev) => [
        ...prev,
        { id: `e-${Date.now()}`, role: 'assistant', content: 'AI service is temporarily busy. Please try again shortly.' },
      ]);
    } finally {
      setSending(false);
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 100);
    }
  };

  const canSend = input.trim().length > 0 && !sending;
  const isFreshChat = messages.length <= 1;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScreenContainer style={styles.flex}>
          <MobileHeader
            eyebrow={cfg.eyebrow}
            title={cfg.title}
            right={
              <TouchableOpacity
                onPress={() => {
                  setSessionId(undefined);
                  setMessages([{ id: `w-${Date.now()}`, role: 'assistant', content: cfg.greeting }]);
                }}
                style={styles.newBtn}
              >
                <Ionicons name="create-outline" size={17} color={COLORS.primary} />
                <Text style={styles.newBtnTxt}>New</Text>
              </TouchableOpacity>
            }
          />

          <ScrollView ref={scrollRef} style={styles.flex} contentContainerStyle={styles.chatList} showsVerticalScrollIndicator={false}>
            {messages.map((m) => {
              const isUser = m.role === 'user';
              return (
                <View key={m.id} style={[styles.row, isUser && styles.rowUser]}>
                  {!isUser && (
                    <View style={styles.botIcon}>
                      <Ionicons name="sparkles" size={14} color={COLORS.primary} />
                    </View>
                  )}
                  <View style={[styles.bubble, isUser ? styles.userBubble : [styles.aiBubble, SHADOW.soft]]}>
                    <Text style={[styles.bubbleTxt, isUser && { color: '#FFFFFF' }]}>{m.content}</Text>
                  </View>
                </View>
              );
            })}

            {/* Full-Width Starter Prompt Cards (Eliminates Empty Void & Clipped Chips!) */}
            {isFreshChat && (
              <SurfaceCard style={{ marginTop: 10 }}>
                <Text style={styles.starterTitle}>Suggested Questions</Text>
                <View style={{ gap: 8 }}>
                  {cfg.prompts.map((p) => (
                    <TouchableOpacity
                      key={p.text}
                      activeOpacity={0.78}
                      onPress={() => sendMessage(p.text)}
                      style={styles.starterRow}
                    >
                      <View style={styles.starterIcon}>
                        <Ionicons name={p.icon} size={16} color={COLORS.primary} />
                      </View>
                      <Text style={styles.starterTxt}>{p.text}</Text>
                      <Ionicons name="arrow-forward" size={15} color={COLORS.muted} />
                    </TouchableOpacity>
                  ))}
                </View>
              </SurfaceCard>
            )}

            {sending && (
              <View style={styles.row}>
                <View style={styles.botIcon}><Ionicons name="sparkles" size={14} color={COLORS.primary} /></View>
                <View style={[styles.bubble, styles.aiBubble]}><ActivityIndicator size="small" color={COLORS.primary} /></View>
              </View>
            )}
          </ScrollView>

          <Text style={styles.disclaimer}>
            AI guidance supports — and never replaces — licensed medical advice.
          </Text>

          <View style={[styles.composer, SHADOW.card]}>
            <TextInput
              value={input}
              onChangeText={setInput}
              placeholder={cfg.placeholder}
              placeholderTextColor={COLORS.placeholder}
              style={[styles.input, Platform.OS === 'web' && ({ outlineStyle: 'none' } as any)]}
              onSubmitEditing={() => sendMessage()}
            />
            <TouchableOpacity
              onPress={() => sendMessage()}
              disabled={!canSend}
              style={[styles.sendBtn, !canSend && styles.sendBtnDisabled]}
            >
              <Ionicons name="arrow-up" size={18} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
        </ScreenContainer>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  flex: { flex: 1 },
  newBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: COLORS.primarySoft,
    borderWidth: 1,
    borderColor: COLORS.primaryBorder,
  },
  newBtnTxt: { fontSize: 12.5, fontWeight: '700', color: COLORS.primary },
  chatList: { paddingVertical: 8, gap: 12 },
  row: { flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
  rowUser: { justifyContent: 'flex-end' },
  botIcon: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: COLORS.primarySoft,
    borderWidth: 1,
    borderColor: COLORS.primaryBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bubble: { maxWidth: '83%', borderRadius: 18, paddingHorizontal: 14, paddingVertical: 11 },
  userBubble: { backgroundColor: COLORS.primary, borderBottomRightRadius: 5 },
  aiBubble: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderBottomLeftRadius: 5,
  },
  bubbleTxt: { fontSize: 14, color: COLORS.ink, lineHeight: 20 },
  starterTitle: { fontSize: 12, fontWeight: '800', color: COLORS.muted, letterSpacing: 0.6, marginBottom: 10, textTransform: 'uppercase' },
  starterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.surfaceSubtle,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    padding: 11,
  },
  starterIcon: {
    width: 30,
    height: 30,
    borderRadius: 9,
    backgroundColor: COLORS.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  starterTxt: { flex: 1, fontSize: 13, fontWeight: '600', color: COLORS.ink, lineHeight: 18 },
  disclaimer: { fontSize: 11, color: COLORS.muted, textAlign: 'center', marginBottom: 7 },
  composer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 999,
    paddingLeft: 16,
    paddingRight: 5,
    paddingVertical: 5,
    marginBottom: 10,
  },
  input: { flex: 1, fontSize: 14.5, color: COLORS.ink, paddingVertical: 6 },
  sendBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendBtnDisabled: { backgroundColor: COLORS.borderStrong },
});
