import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, Pressable, ActivityIndicator, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { formatDistanceToNow } from 'date-fns';
import { apiFetch } from '@/src/api/client';
import { useAuth } from '@/src/context/AuthContext';
import { colors, radius, spacing, typography } from '@/src/theme/tokens';

type Notif = { notif_id: string; kind: string; text: string; data?: any; read: boolean; created_at: string };

const iconFor: Record<string, string> = {
  new_bid: 'pricetags',
  hired: 'briefcase',
  completed: 'checkmark-circle',
  paid: 'cash',
};

export default function Notifications() {
  const { token } = useAuth();
  const router = useRouter();
  const [items, setItems] = useState<Notif[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    if (!token) return;
    try {
      const d = await apiFetch<{ items: Notif[] }>('/notifications', { token });
      setItems(d.items);
    } catch {}
  }, [token]);

  useEffect(() => {
    setLoading(true); load().finally(() => setLoading(false));
  }, [load]);

  const markAllRead = async () => {
    if (!token) return;
    await apiFetch('/notifications/read-all', { method: 'POST', token });
    await load();
  };

  return (
    <View style={styles.root} testID="notifications-screen">
      <SafeAreaView edges={['top']} style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={12} testID="notif-back"><Ionicons name="chevron-back" size={26} color={colors.onSurface} /></Pressable>
        <Text style={styles.headerTitle}>Notifications</Text>
        <Pressable onPress={markAllRead} hitSlop={12} testID="notif-mark-read">
          <Text style={styles.markRead}>Mark all read</Text>
        </Pressable>
      </SafeAreaView>
      {loading ? (
        <View style={styles.center}><ActivityIndicator color={colors.brandPrimary} /></View>
      ) : (
        <FlatList
          data={items}
          keyExtractor={(n) => n.notif_id}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }} />}
          renderItem={({ item }) => {
            let when = '';
            try { when = formatDistanceToNow(new Date(item.created_at), { addSuffix: true }); } catch {}
            const icon = iconFor[item.kind] || 'notifications';
            return (
              <Pressable
                testID={`notif-${item.notif_id}`}
                style={[styles.item, !item.read && styles.itemUnread]}
                onPress={() => {
                  if (item.data?.job_id) router.push(`/job/${item.data.job_id}`);
                }}
              >
                <View style={styles.iconWrap}>
                  <Ionicons name={icon as any} size={18} color={colors.onBrandTertiary} />
                </View>
                <View style={{ flex: 1, marginLeft: spacing.md }}>
                  <Text style={styles.text}>{item.text}</Text>
                  <Text style={styles.time}>{when}</Text>
                </View>
                {!item.read && <View style={styles.dot} />}
              </Pressable>
            );
          }}
          ItemSeparatorComponent={() => <View style={styles.sep} />}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Ionicons name="notifications-off-outline" size={44} color={colors.muted} />
              <Text style={styles.emptyTitle}>No notifications yet</Text>
              <Text style={styles.emptySub}>You&apos;ll get notified when someone bids or when a job status changes.</Text>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.surface },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: spacing.lg, paddingVertical: spacing.md,
    borderBottomWidth: 1, borderBottomColor: colors.divider,
  },
  headerTitle: { fontSize: typography.size.lg, fontWeight: '700' },
  markRead: { color: colors.brandPrimary, fontSize: typography.size.sm, fontWeight: '600' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  item: { flexDirection: 'row', alignItems: 'center', padding: spacing.lg, backgroundColor: colors.surface },
  itemUnread: { backgroundColor: colors.brandTertiary },
  iconWrap: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: colors.brandTertiary, alignItems: 'center', justifyContent: 'center',
  },
  text: { fontSize: typography.size.base, color: colors.onSurface },
  time: { fontSize: typography.size.sm, color: colors.muted, marginTop: 2 },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.brandPrimary },
  sep: { height: 1, backgroundColor: colors.divider },
  empty: { alignItems: 'center', paddingVertical: spacing.xxxl * 2, paddingHorizontal: spacing.xl },
  emptyTitle: { fontSize: typography.size.lg, fontWeight: '700', color: colors.onSurface, marginTop: spacing.md },
  emptySub: { color: colors.muted, marginTop: spacing.xs, textAlign: 'center' },
});
