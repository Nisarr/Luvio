import React, { useCallback, useState } from 'react';
import { View, Text, StyleSheet, FlatList, Pressable, RefreshControl, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useRouter, useFocusEffect } from 'expo-router';
import { formatDistanceToNow } from 'date-fns';
import { apiFetch } from '@/src/api/client';
import { useAuth } from '@/src/context/AuthContext';
import { colors, radius, spacing, typography } from '@/src/theme/tokens';

type Thread = {
  thread_id: string;
  job_id: string;
  job_title: string;
  last_message: string;
  last_message_at: string;
  other?: { name: string; avatar_url?: string; user_id: string };
};

export default function Chats() {
  const { token } = useAuth();
  const router = useRouter();
  const [threads, setThreads] = useState<Thread[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    if (!token) return;
    try {
      const d = await apiFetch<Thread[]>('/threads', { token });
      setThreads(d);
    } catch {}
  }, [token]);

  useFocusEffect(useCallback(() => {
    setLoading(true); load().finally(() => setLoading(false));
  }, [load]));

  return (
    <View style={styles.root} testID="chats-screen">
      <SafeAreaView edges={['top']} style={styles.header}>
        <Text style={styles.h1}>Chats</Text>
      </SafeAreaView>
      {loading ? (
        <View style={styles.center}><ActivityIndicator color={colors.brandPrimary} /></View>
      ) : (
        <FlatList
          data={threads}
          keyExtractor={(t) => t.thread_id}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }} />}
          renderItem={({ item }) => {
            let when = '';
            try { when = item.last_message_at ? formatDistanceToNow(new Date(item.last_message_at), { addSuffix: true }) : ''; } catch {}
            return (
              <Pressable
                testID={`thread-${item.thread_id}`}
                style={styles.row}
                onPress={() => router.push(`/chat/${item.thread_id}`)}
              >
                {item.other?.avatar_url ? (
                  <Image source={item.other.avatar_url} style={styles.avatar} />
                ) : (
                  <View style={[styles.avatar, styles.avatarFallback]}>
                    <Text style={styles.avatarText}>{(item.other?.name || '?').slice(0, 1).toUpperCase()}</Text>
                  </View>
                )}
                <View style={{ flex: 1, marginLeft: spacing.md }}>
                  <View style={styles.rowTop}>
                    <Text style={styles.name} numberOfLines={1}>{item.other?.name || 'User'}</Text>
                    <Text style={styles.time}>{when}</Text>
                  </View>
                  <Text style={styles.job} numberOfLines={1}>Re: {item.job_title}</Text>
                  <Text style={styles.last} numberOfLines={1}>{item.last_message || 'Start the conversation'}</Text>
                </View>
              </Pressable>
            );
          }}
          ItemSeparatorComponent={() => <View style={styles.sep} />}
          contentContainerStyle={{ paddingBottom: 120 }}
          ListEmptyComponent={
            <View style={styles.empty} testID="chats-empty">
              <Ionicons name="chatbubbles-outline" size={44} color={colors.muted} />
              <Text style={styles.emptyTitle}>No conversations yet</Text>
              <Text style={styles.emptySub}>Send an offer on a job to start chatting.</Text>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.surface },
  header: { paddingHorizontal: spacing.lg, paddingVertical: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.divider },
  h1: { fontSize: typography.size.xxl, fontWeight: '700', color: colors.onSurface },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  row: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: spacing.lg, paddingVertical: spacing.md,
    backgroundColor: colors.surface,
  },
  avatar: { width: 52, height: 52, borderRadius: 26, backgroundColor: colors.brandTertiary },
  avatarFallback: { alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: colors.onBrandTertiary, fontWeight: '700', fontSize: 20 },
  rowTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  name: { fontSize: typography.size.base, fontWeight: '700', color: colors.onSurface, flex: 1, marginRight: spacing.sm },
  time: { fontSize: 11, color: colors.muted },
  job: { fontSize: typography.size.sm, color: colors.brandPrimary, marginTop: 2 },
  last: { fontSize: typography.size.sm, color: colors.onSurfaceTertiary, marginTop: 2 },
  sep: { height: 1, backgroundColor: colors.divider, marginLeft: 80 },
  empty: { alignItems: 'center', paddingVertical: spacing.xxxl * 2 },
  emptyTitle: { fontSize: typography.size.lg, fontWeight: '700', color: colors.onSurface, marginTop: spacing.md },
  emptySub: { color: colors.muted, marginTop: spacing.xs, textAlign: 'center', paddingHorizontal: spacing.xl },
});
