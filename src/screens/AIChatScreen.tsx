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
import { COLORS } from '../theme/theme';
import { PageHero, ScreenContainer, TopBar } from '../components/UI';

const QUICK_PROMPTS = [
  'Summarize my latest lab trends',
  'Kya main Metformin khane ke baad loon?',
  'Tips to lower systolic blood pressure',
];

export default function AIChatScreen() {
  const [sessionId, setSessionId] = useState<string | undefined>(undefined);
  const [messages, setMessages] = useState<{ id: string; role: string; content: string }[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content:
        'Assalam-o-Alaikum! I am your HealthSphere AI Assistant. Ask me about your lab trends, medications, or symptoms in English or Urdu.',
    },
  ]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const scrollRef = useRef<ScrollView>(null);

  useEffect(() => {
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
  }, []);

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

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScreenContainer style={styles.flex}>
          <TopBar roleLabel="AI Chat" />
          <PageHero
            title="AI Health Assistant"
            subtitle="Bilingual English & Urdu guidance grounded in your medical history."
            badge="EHR Context Active"
          />

          <ScrollView ref={scrollRef} style={styles.flex} contentContainerStyle={styles.chatList} showsVerticalScrollIndicator={false}>
            {messages.map((m) => {
              const isUser = m.role === 'user';
              return (
                <View key={m.id} style={[styles.msgRow, isUser && styles.msgRowUser]}>
                  {!isUser && (
                    <View style={styles.botAvatar}>
                      <Ionicons name="sparkles" size={14} color={COLORS.primary} />
                    </View>
                  )}
                  <View style={[styles.bubble, isUser ? styles.userBubble : styles.aiBubble]}>
                    <Text style={[styles.bubbleText, isUser && styles.userBubbleText]}>{m.content}</Text>
                  </View>
                </View>
              );
            })}
            {sending && (
              <View style={styles.msgRow}>
                <View style={styles.botAvatar}>
                  <Ionicons name="sparkles" size={14} color={COLORS.primary} />
                </View>
                <View style={[styles.bubble, styles.aiBubble]}>
                  <ActivityIndicator size="small" color={COLORS.primary} />
                </View>
              </View>
            )}
          </ScrollView>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.promptStrip} contentContainerStyle={{ gap: 7 }}>
            {QUICK_PROMPTS.map((p) => (
              <TouchableOpacity key={p} onPress={() => sendMessage(p)} style={styles.promptPill}>
                <Text style={styles.promptText}>{p}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <View style={styles.composer}>
            <TextInput
              value={input}
              onChangeText={setInput}
              placeholder="Ask in English or Urdu..."
              placeholderTextColor={COLORS.placeholder}
              style={styles.input}
              onSubmitEditing={() => sendMessage()}
            />
            <TouchableOpacity onPress={() => sendMessage()} disabled={sending} style={styles.sendBtn}>
              <Ionicons name="send" size={16} color="#FFFFFF" />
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
  chatList: { paddingVertical: 6, gap: 10 },
  msgRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
  msgRowUser: { justifyContent: 'flex-end' },
  botAvatar: {
    width: 28,
    height: 28,
    borderRadius: 9,
    backgroundColor: COLORS.primarySoft,
    borderWidth: 1,
    borderColor: COLORS.primaryRing,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bubble: { maxWidth: '82%', borderRadius: 14, paddingHorizontal: 13, paddingVertical: 10 },
  userBubble: { backgroundColor: COLORS.primary, borderBottomRightRadius: 4 },
  aiBubble: { backgroundColor: COLORS.surface, borderWidth: 1, borderColor: COLORS.border, borderBottomLeftRadius: 4 },
  bubbleText: { fontSize: 13.5, color: COLORS.ink, lineHeight: 20 },
  userBubbleText: { color: '#FFFFFF' },
  promptStrip: { maxHeight: 38, marginTop: 4, marginBottom: 8 },
  promptPill: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
  },
  promptText: { fontSize: 11.5, fontWeight: '600', color: COLORS.inkSecondary },
  composer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderInput,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginBottom: 10,
  },
  input: { flex: 1, fontSize: 14, color: COLORS.ink, paddingVertical: 6 },
  sendBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
