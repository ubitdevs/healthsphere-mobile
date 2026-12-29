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
import { ScreenContainer } from '../components/UI';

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
    const tempUser = { id: `u-${Date.now()}`, role: 'user', content: text };
    setMessages((prev) => [...prev, tempUser]);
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
          <View style={styles.header}>
            <Text style={styles.title}>AI Health Assistant</Text>
            <Text style={styles.sub}>Context-aware Bilingual Clinical Chat (EN / Urdu)</Text>
          </View>

          <ScrollView ref={scrollRef} style={styles.flex} contentContainerStyle={styles.chatList}>
            {messages.map((m) => {
              const isUser = m.role === 'user';
              return (
                <View key={m.id} style={[styles.bubble, isUser ? styles.userBubble : styles.aiBubble]}>
                  <Text style={[styles.bubbleText, isUser && styles.userBubbleText]}>{m.content}</Text>
                </View>
              );
            })}
            {sending && (
              <View style={[styles.bubble, styles.aiBubble]}>
                <ActivityIndicator size="small" color={COLORS.primary} />
              </View>
            )}
          </ScrollView>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.promptStrip} contentContainerStyle={{ gap: 6 }}>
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
              placeholderTextColor={COLORS.muted}
              style={styles.input}
              onSubmitEditing={() => sendMessage()}
            />
            <TouchableOpacity onPress={() => sendMessage()} disabled={sending} style={styles.sendBtn}>
              <Ionicons name="send" size={18} color="#FFFFFF" />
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
  header: { paddingTop: 12, paddingBottom: 8 },
  title: { fontSize: 21, fontWeight: '900', color: COLORS.ink },
  sub: { fontSize: 12, color: COLORS.muted, marginTop: 2 },
  chatList: { paddingVertical: 10, gap: 10 },
  bubble: { maxWidth: '86%', borderRadius: 16, padding: 12 },
  userBubble: { alignSelf: 'flex-end', backgroundColor: COLORS.primary },
  aiBubble: { alignSelf: 'flex-start', backgroundColor: COLORS.surface, borderWidth: 1, borderColor: COLORS.border },
  bubbleText: { fontSize: 13.5, color: COLORS.ink, lineHeight: 20 },
  userBubbleText: { color: '#FFFFFF' },
  promptStrip: { maxHeight: 38, marginBottom: 8 },
  promptPill: { backgroundColor: COLORS.primarySoft, borderWidth: 1, borderColor: COLORS.primaryLight, borderRadius: 999, paddingHorizontal: 12, justifyContent: 'center' },
  promptText: { fontSize: 11.5, fontWeight: '600', color: COLORS.primary },
  composer: { flexDirection: 'row', gap: 8, paddingBottom: 12, alignItems: 'center' },
  input: { flex: 1, backgroundColor: COLORS.surface, borderWidth: 1, borderColor: COLORS.border, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 11, fontSize: 14, color: COLORS.ink },
  sendBtn: { width: 46, height: 46, borderRadius: 14, backgroundColor: COLORS.primary, alignItems: 'center', justifyContent: 'center' },
});
