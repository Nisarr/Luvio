import React, { useCallback, useState } from 'react';
import { View, Text, StyleSheet, FlatList, Pressable, ActivityIndicator, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useRouter, useFocusEffect } from 'expo-router';
import { apiFetch } from '@/src/api/client';
import { useAuth } from '@/src/context/AuthContext';
import { colors, radius, spacing, typography, shadows } from '@/src/theme/tokens';
import { useCurrency } from '@/src/hooks/useCurrency';
import { formatMoney } from '@/src/utils/currency';

type L = {
  listing_id: string; title: string; price: number; currency?: string; listing_type: 'sell' | 'giveaway';
  photos?: string[]; status: string; city: string; area: string;
};

export default function MyListings() {
  const { token } = useAuth();
  const { format } = useCurrency();
  const router = useRouter();
  const [items, setItems] = useState<L[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    if (!token) return;
    try {
      const d = await apiFetch<L[]>('/listings/mine', { token });
      setItems(d);
    } catch {}
  }, [token]);

  useFocusEffect(useCallback(() => {
    setLoading(true); load().finally(() => setLoading(false));
  }, [load]));

  return (
    <View style={styles.root} testID="my-listings-screen">
      <SafeAreaView edges={['top']} style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={12} testID="my-listings-back">
          <Ionicons name="chevron-back" size={26} color={colors.onSurface} />
        </Pressable>
        <Text style={styles.headerTitle}>My listings</Text>
        <Pressable onPress={() => router.push('/post-item')} hitSlop={12} testID="my-listings-add">
          <Ionicons name="add" size={26} color={colors.brandPrimary} />
        </Pressable>
      </SafeAreaView>
      {loading ? (
        <View style={styles.center}><ActivityIndicator color={colors.brandPrimary} /></View>
      ) : (
        <FlatList
          data={items}
          keyExtractor={(x) => x.listing_id}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }} />}
          renderItem={({ item }) => {
            const isFree = item.listing_type === 'giveaway' || item.price === 0;
            return (
              <Pressable style={styles.row} onPress={() => router.push(`/listing/${item.listing_id}`)} testID={`my-listing-${item.listing_id}`}>
                <View style={styles.photoBox}>
                  {item.photos?.[0] ? (
                    <Image source={item.photos[0]} style={styles.photo} />
                  ) : (
                    <View style={[styles.photo, { alignItems: 'center', justifyContent: 'center' }]}>
                      <Ionicons name="image-outline" size={22} color={colors.muted} />
                    </View>
                  )}
                </View>
                <View style={{ flex: 1, marginLeft: spacing.md }}>
                  <Text style={styles.title} numberOfLines={1}>{item.title}</Text>
                  <Text style={styles.price}>{isFree ? 'FREE' : (item.currency && item.currency !== 'USD' ? formatMoney(item.price, item.currency) : format(item.price))}</Text>
                  <View style={styles.metaRow}>
                    <View style={[styles.statusPill, item.status === 'sold' && { backgroundColor: colors.brandTertiary }]}>
                      <Text style={styles.statusText}>{item.status.toUpperCase()}</Text>
                    </View>
                    <Text style={styles.meta}>{item.area}, {item.city}</Text>
                  </View>
                </View>
              </Pressable>
            );
          }}
          contentContainerStyle={{ padding: spacing.lg, gap: spacing.md, paddingBottom: 120 }}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Ionicons name="cube-outline" size={44} color={colors.muted} />
              <Text style={styles.emptyTitle}>No items yet</Text>
              <Pressable style={styles.emptyBtn} onPress={() => router.push('/post-item')} testID="my-listings-empty-post">
                <Text style={styles.emptyBtnText}>Post your first item</Text>
              </Pressable>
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
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  row: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: colors.surfaceSecondary, borderRadius: radius.lg,
    padding: spacing.md, borderWidth: 1, borderColor: colors.border,
    ...shadows.soft,
  },
  photoBox: { width: 72, height: 72, borderRadius: radius.md, overflow: 'hidden', backgroundColor: colors.surfaceTertiary },
  photo: { width: '100%', height: '100%' },
  title: { fontSize: typography.size.base, color: colors.onSurface, fontWeight: '700' },
  price: { color: colors.brandPrimary, fontWeight: '700', fontSize: typography.size.lg, marginTop: 4 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: 4 },
  statusPill: {
    backgroundColor: colors.surfaceTertiary, borderRadius: radius.pill,
    paddingHorizontal: spacing.sm, paddingVertical: 3,
  },
  statusText: { fontSize: 10, fontWeight: '700', color: colors.onSurfaceSecondary },
  meta: { color: colors.muted, fontSize: typography.size.sm, flexShrink: 1 },
  empty: { alignItems: 'center', paddingVertical: spacing.xxxl * 2 },
  emptyTitle: { fontSize: typography.size.lg, fontWeight: '700', color: colors.onSurface, marginTop: spacing.md },
  emptyBtn: {
    marginTop: spacing.lg, backgroundColor: colors.brandPrimary,
    paddingVertical: 12, paddingHorizontal: spacing.xl, borderRadius: radius.pill,
  },
  emptyBtnText: { color: colors.onBrandPrimary, fontWeight: '700' },
});
