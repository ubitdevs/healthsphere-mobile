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
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { aiApi } from '../api/endpoints';
import { COLORS, GRADIENTS, SHADOW } from '../theme/theme';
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
        'Assalam-o-Alaikum! I am your HealthSphere AI Health Assistant. Ask me about your lab trends, medications, or symptoms in English or Urdu.',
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
          <LinearGradient colors={GRADIENTS.hero} style={[styles.headerCard, SHADOW.elevated]}>
            <View style={styles.aiBadge}>
              <Ionicons name="sparkles" size={18} color={COLORS.accent} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.title}>HealthSphere AI Assistant</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 }}>
                <View style={styles.onlineDot} />
                <Text style={styles.sub}>Bilingual English &amp; Urdu • Context-Aware EHR</Text>
              </View>
            </View>
          </LinearGradient>

          <ScrollView ref={scrollRef} style={styles.flex} contentContainerStyle={styles.chatList} showsVerticalScrollIndicator={false}>
            {messages.map((m) => {
              const isUser = m.role === 'user';
              return (
                <View key={m.id} style={[styles.msgRow, isUser && styles.msgRowUser]}>
                  {!isUser && (
                    <View style={styles.botAvatar}>
                      <Ionicons name="sparkles" size={14} color="#FFFFFF" />
                    </View>
                  )}
                  <View style={[styles.bubble, isUser ? styles.userBubble : [styles.aiBubble, SHADOW.card]]}>
                    <Text style={[styles.bubbleText, isUser && styles.userBubbleText]}>{m.content}</Text>
                  </View>
                </View>
              );
            })}
            {sending && (
              <View style={styles.msgRow}>
                <View style={styles.botAvatar}><Ionicons name="sparkles" size={14} color="#FFFFFF" /></View>
                <View style={[styles.bubble, styles.aiBubble]}><ActivityIndicator size="small" color={COLORS.primary} /></View>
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

          <View style={[styles.composer, SHADOW.card]}>
            <TextInput
              value={input}
              onChangeText={setInput}
              placeholder="Ask in English or Urdu..."
              placeholderTextColor={COLORS.muted}
              style={styles.input}
              onSubmitEditing={() => sendMessage()}
            />
            <TouchableOpacity onPress={() => sendMessage()} disabled={sending} style={styles.sendBtn}>
              <Ionicons name="send" size={17} color="#FFFFFF" />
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
  headerCard: { borderRadius: 22, padding: 16, marginTop: 10, marginBottom: 8, flexDirection: 'row', alignItems: 'center', gap: 12 },
  aiBadge: { width: 42, height: 42, borderRadius: 14, backgroundColor: 'rgba(45,212,191,0.18)', borderWidth: 1, borderColor: 'rgba(45,212,191,0.4)', alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 17, fontWeight: '900', color: '#FFFFFF' },
  onlineDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: COLORS.accent },
  sub: { fontSize: 11.5, color: COLORS.primaryLight, fontWeight: '600' },
  chatList: { paddingVertical: 10, gap: 12 },
  msgRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
  msgRowUser: { justifyContent: 'flex-end' },
  botAvatar: { width: 28, height: 28, borderRadius: 10, backgroundColor: COLORS.primary, alignItems: 'center', justifyContent: 'center' },
  bubble: { maxWidth: '80%', borderRadius: 20, paddingHorizontal: 14, paddingVertical: 11 },
  userBubble: { backgroundColor: COLORS.primary, borderBottomRightRadius: 6 },
  aiBubble: { backgroundColor: COLORS.surface, borderWidth: 1, borderColor: COLORS.borderLight, borderBottomLeftRadius: 6 },
  bubbleText: { fontSize: 13.5, color: COLORS.ink, lineHeight: 20 },
  userBubbleText: { color: '#FFFFFF' },
  promptStrip: { maxHeight: 38, marginBottom: 8 },
  promptPill: { backgroundColor: COLORS.primarySoft, borderWidth: 1, borderColor: '#99F6E4', borderRadius: 999, paddingHorizontal: 13, justifyContent: 'center' },
  promptText: { fontSize: 11.5, fontWeight: '700', color: COLORS.primary },
  composer: { flexDirection: 'row', gap: 8, backgroundColor: COLORS.surface, borderRadius: 20, padding: 6, marginBottom: 8, borderWidth: 1, borderColor: COLORS.border, alignItems: 'center' },
  input: { flex: 1, paddingHorizontal: 12, paddingVertical: 9, fontSize: 14, color: COLORS.ink },
  sendBtn: { width: 42, height: 42, borderRadius: 15, backgroundColor: COLORS.primary, alignItems: 'center', justifyContent: 'center' },
});
