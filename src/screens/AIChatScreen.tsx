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
import { COLORS, SHADOW } from '../theme/theme';
import { MobileHeader, ScreenContainer } from '../components/UI';

const QUICK_PROMPTS = [
  'Summarize my latest lab trends',
  'Kya main Metformin khane ke baad loon?',
  'Tips to lower blood pressure',
];

export default function AIChatScreen() {
  const [sessionId, setSessionId] = useState<string | undefined>(undefined);
  const [messages, setMessages] = useState<{ id: string; role: string; content: string }[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content: 'Assalam-o-Alaikum! Ask me anything about your lab trends, medications, or symptoms in English or Urdu.',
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
          <MobileHeader
            eyebrow="Bilingual English & Urdu"
            title="AI Health Assistant"
            right={
              <TouchableOpacity
                onPress={() => {
                  setSessionId(undefined);
                  setMessages([{ id: 'w2', role: 'assistant', content: 'New conversation started. How can I help you today?' }]);
                }}
                style={styles.newBtn}
              >
                <Ionicons name="create-outline" size={18} color={COLORS.primary} />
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
            {sending && (
              <View style={styles.row}>
                <View style={styles.botIcon}><Ionicons name="sparkles" size={14} color={COLORS.primary} /></View>
                <View style={[styles.bubble, styles.aiBubble]}><ActivityIndicator size="small" color={COLORS.primary} /></View>
              </View>
            )}
          </ScrollView>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.prompts} contentContainerStyle={{ gap: 8 }}>
            {QUICK_PROMPTS.map((p) => (
              <TouchableOpacity key={p} onPress={() => sendMessage(p)} style={[styles.promptChip, SHADOW.soft]}>
                <Text style={styles.promptTxt}>{p}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <View style={[styles.composer, SHADOW.card]}>
            <TextInput
              value={input}
              onChangeText={setInput}
              placeholder="Message in English or Urdu..."
              placeholderTextColor={COLORS.placeholder}
              style={styles.input}
              onSubmitEditing={() => sendMessage()}
            />
            <TouchableOpacity onPress={() => sendMessage()} disabled={sending} style={styles.sendBtn}>
              <Ionicons name="arrow-up" size={19} color="#FFFFFF" />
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
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chatList: { paddingVertical: 8, gap: 12 },
  row: { flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
  rowUser: { justifyContent: 'flex-end' },
  botIcon: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: COLORS.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bubble: { maxWidth: '82%', borderRadius: 20, paddingHorizontal: 15, paddingVertical: 11 },
  userBubble: { backgroundColor: COLORS.primary, borderBottomRightRadius: 6 },
  aiBubble: { backgroundColor: COLORS.surface, borderBottomLeftRadius: 6 },
  bubbleTxt: { fontSize: 14.5, color: COLORS.ink, lineHeight: 21 },
  prompts: { maxHeight: 40, marginBottom: 8 },
  promptChip: { backgroundColor: COLORS.surface, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999 },
  promptTxt: { fontSize: 12, fontWeight: '600', color: COLORS.inkSecondary },
  composer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.surface,
    borderRadius: 999,
    paddingLeft: 18,
    paddingRight: 6,
    paddingVertical: 6,
    marginBottom: 12,
  },
  input: { flex: 1, fontSize: 15, color: COLORS.ink, paddingVertical: 6 },
  sendBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
