import React, { useCallback, useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TextInput, Pressable, KeyboardAvoidingView, Platform, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { apiFetch, wsUrl } from '@/src/api/client';
import { useAuth } from '@/src/context/AuthContext';
import { colors, radius, spacing, typography } from '@/src/theme/tokens';
import { useI18n } from '@/src/i18n';

type Msg = { message_id: string; sender_id: string; sender_name: string; text: string; created_at: string };
type Thread = { thread_id: string; job_id: string; job_title: string; participants: string[] };

export default function ChatThread() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { token, user } = useAuth();
  const { t } = useI18n();
  const router = useRouter();
  const [messages, setMessages] = useState<Msg[]>([]);
  const [thread, setThread] = useState<Thread | null>(null);
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(true);
  const [connected, setConnected] = useState(false);
  const wsRef = useRef<WebSocket | null>(null);
  const listRef = useRef<FlatList<Msg>>(null);

  const load = useCallback(async () => {
    if (!token || !id) return;
    try {
      const d = await apiFetch<{ thread: Thread; messages: Msg[] }>(`/threads/${id}/messages`, { token });
      setThread(d.thread);
      setMessages(d.messages);
    } catch {}
  }, [token, id]);

  useEffect(() => {
    setLoading(true);
    load().finally(() => setLoading(false));
  }, [load]);

  useEffect(() => {
    if (!token || !id) return;
    try {
      const url = wsUrl(`/ws/chat/${id}`, token);
      const ws = new WebSocket(url);
      wsRef.current = ws;
      ws.onopen = () => setConnected(true);
      ws.onclose = () => setConnected(false);
      ws.onerror = () => setConnected(false);
      ws.onmessage = (ev) => {
        try {
          const payload = JSON.parse(ev.data);
          if (payload.type === 'message') {
            setMessages(prev => {
              if (prev.find(m => m.message_id === payload.data.message_id)) return prev;
              return [...prev, payload.data];
            });
            setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 50);
          }
        } catch {}
      };
      return () => { try { ws.close(); } catch {} };
    } catch { setConnected(false); }
  }, [token, id]);

  const send = async () => {
    const t = text.trim();
    if (!t) return;
    setText('');
    // Prefer WebSocket if connected, else REST fallback
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ text: t }));
    } else {
      try {
        const msg = await apiFetch<Msg>(`/threads/${id}/messages`, {
          method: 'POST', token: token || undefined, body: { text: t },
        });
        setMessages(prev => [...prev, msg]);
        setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 50);
      } catch {}
    }
  };

  const otherId = thread?.participants?.find(p => p !== user?.user_id);

  return (
    <View style={styles.root} testID="chat-thread-screen">
      <SafeAreaView edges={['top']} style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={12} testID="chat-back">
          <Ionicons name="chevron-back" size={26} color={colors.onSurface} />
        </Pressable>
        <View style={{ flex: 1, marginHorizontal: spacing.md }}>
          <Text style={styles.headerTitle} numberOfLines={1}>Chat</Text>
          {thread?.job_title ? <Text style={styles.headerSub} numberOfLines={1}>Re: {thread.job_title}</Text> : null}
        </View>
        {thread?.job_id ? (
          <Pressable
            testID="chat-view-job"
            style={styles.viewJobBtn}
            onPress={() => router.push(`/job/${thread.job_id}`)}
          >
            <Text style={styles.viewJobText}>View job</Text>
          </Pressable>
        ) : null}
      </SafeAreaView>

      {loading ? (
        <View style={styles.center}><ActivityIndicator color={colors.brandPrimary} /></View>
      ) : (
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={{ flex: 1 }}
          keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}
        >
          <FlatList
            ref={listRef}
            data={messages}
            keyExtractor={(m) => m.message_id}
            renderItem={({ item }) => {
              const mine = item.sender_id === user?.user_id;
              return (
                <View style={[styles.bubbleRow, mine ? { justifyContent: 'flex-end' } : { justifyContent: 'flex-start' }]}>
                  <View style={[styles.bubble, mine ? styles.mine : styles.theirs]}>
                    <Text style={mine ? styles.mineText : styles.theirsText}>{item.text}</Text>
                  </View>
                </View>
              );
            }}
            contentContainerStyle={{ padding: spacing.lg, paddingBottom: spacing.md }}
            onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: false })}
            ListEmptyComponent={
              <View style={{ alignItems: 'center', paddingVertical: spacing.xxxl }}>
                <Ionicons name="chatbubble-ellipses-outline" size={40} color={colors.muted} />
                <Text style={{ color: colors.muted, marginTop: spacing.sm }}>{t('chats.sayHi')}</Text>
              </View>
            }
          />
          <View style={styles.inputRow}>
            <TextInput
              testID="chat-input"
              style={styles.input}
              value={text}
              onChangeText={setText}
              placeholder={t('chats.typeMessage')}
              placeholderTextColor={colors.muted}
              multiline
            />
            <Pressable style={styles.sendBtn} onPress={send} testID="chat-send">
              <Ionicons name="arrow-up" size={20} color={colors.onBrandPrimary} />
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.surface },
  header: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: spacing.lg, paddingVertical: spacing.sm,
    borderBottomWidth: 1, borderBottomColor: colors.divider,
  },
  headerTitle: { fontSize: typography.size.lg, fontWeight: '700', color: colors.onSurface },
  headerSub: { fontSize: typography.size.sm, color: colors.brandPrimary, marginTop: 2 },
  viewJobBtn: { paddingHorizontal: spacing.md, paddingVertical: 6, backgroundColor: colors.brandTertiary, borderRadius: radius.pill },
  viewJobText: { color: colors.onBrandTertiary, fontWeight: '700', fontSize: typography.size.sm },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  bubbleRow: { flexDirection: 'row', marginBottom: spacing.sm },
  bubble: { maxWidth: '78%', paddingHorizontal: spacing.md, paddingVertical: 10, borderRadius: radius.lg },
  mine: { backgroundColor: colors.brandPrimary, borderBottomRightRadius: 4 },
  theirs: { backgroundColor: colors.surfaceTertiary, borderBottomLeftRadius: 4 },
  mineText: { color: colors.onBrandPrimary, fontSize: typography.size.base, lineHeight: 20 },
  theirsText: { color: colors.onSurface, fontSize: typography.size.base, lineHeight: 20 },
  inputRow: {
    flexDirection: 'row', alignItems: 'flex-end',
    padding: spacing.md, gap: spacing.sm,
    borderTopWidth: 1, borderTopColor: colors.divider,
    backgroundColor: colors.surfaceSecondary,
  },
  input: {
    flex: 1, minHeight: 44, maxHeight: 120,
    backgroundColor: colors.surfaceTertiary, borderRadius: radius.lg,
    paddingHorizontal: spacing.md, paddingVertical: 10,
    fontSize: typography.size.base, color: colors.onSurface,
  },
  sendBtn: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: colors.brandPrimary,
    alignItems: 'center', justifyContent: 'center',
  },
});
