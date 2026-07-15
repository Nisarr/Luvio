import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, FlatList, Pressable, RefreshControl, TextInput, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import * as Location from 'expo-location';
import { useRouter, useFocusEffect } from 'expo-router';
import { apiFetch } from '@/src/api/client';
import { useAuth } from '@/src/context/AuthContext';
import { colors, radius, spacing, typography, shadows } from '@/src/theme/tokens';
import { useCurrency } from '@/src/hooks/useCurrency';
import { formatMoney } from '@/src/utils/currency';

type Category = { key: string; label: string; icon: string };
type Listing = {
  listing_id: string;
  title: string;
  price: number;
  currency?: string;
  listing_type: 'sell' | 'giveaway';
  category: string;
  city: string;
  area: string;
  photos?: string[];
  distance_km?: number | null;
  seller_name?: string;
};

export default function Market() {
  const { format } = useCurrency();
  const { token, user } = useAuth();
  const router = useRouter();
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCat, setSelectedCat] = useState<string>('All');
  const [listingType, setListingType] = useState<'all' | 'sell' | 'giveaway'>('all');
  const [items, setItems] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [q, setQ] = useState('');
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);

  const cityFilter = user?.city || '';

  const load = useCallback(async () => {
    if (!token) return;
    const p = new URLSearchParams();
    if (cityFilter) p.append('city', cityFilter);
    if (selectedCat && selectedCat !== 'All') p.append('category', selectedCat);
    if (listingType !== 'all') p.append('listing_type', listingType);
    if (coords) { p.append('lat', String(coords.lat)); p.append('lng', String(coords.lng)); }
    if (q.trim()) p.append('q', q.trim());
    try {
      const d = await apiFetch<Listing[]>(`/listings?${p.toString()}`, { token });
      setItems(d);
    } catch { setItems([]); }
  }, [token, cityFilter, selectedCat, listingType, coords, q]);

  useEffect(() => {
    (async () => {
      try {
        const meta = await apiFetch<{ listing_categories: Category[] }>('/meta/categories', { token: token || undefined });
        setCategories([{ key: 'All', label: 'All', icon: 'apps-outline' }, ...(meta.listing_categories || [])]);
      } catch {}
    })();
  }, [token]);

  useEffect(() => {
    (async () => {
      try {
        const { status } = await Location.getForegroundPermissionsAsync();
        if (status === 'granted') {
          const pos = await Location.getLastKnownPositionAsync().catch(() => null);
          if (pos) setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        }
      } catch {}
    })();
  }, []);

  useFocusEffect(useCallback(() => {
    setLoading(true);
    load().finally(() => setLoading(false));
  }, [load]));

  const requestLocation = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') return;
      const pos = await Location.getCurrentPositionAsync({});
      setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
    } catch {}
  };

  const onRefresh = async () => { setRefreshing(true); await load(); setRefreshing(false); };

  const renderItem = ({ item }: { item: Listing }) => {
    const isFree = item.listing_type === 'giveaway' || item.price === 0;
    const photo = item.photos?.[0];
    return (
      <Pressable
        testID={`listing-${item.listing_id}`}
        style={styles.card}
        onPress={() => router.push(`/listing/${item.listing_id}`)}
      >
        <View style={styles.photoBox}>
          {photo ? (
            <Image source={photo} style={styles.photo} contentFit="cover" />
          ) : (
            <View style={[styles.photo, { alignItems: 'center', justifyContent: 'center' }]}>
              <Ionicons name="image-outline" size={30} color={colors.muted} />
            </View>
          )}
          {isFree && (
            <View style={styles.freeBadge}>
              <Text style={styles.freeBadgeText}>FREE</Text>
            </View>
          )}
        </View>
        <View style={styles.cardBody}>
          <Text style={styles.price} numberOfLines={1}>
            {isFree ? 'Free' : (item.currency && item.currency !== 'USD' ? formatMoney(item.price, item.currency) : format(item.price))}
          </Text>
          <Text style={styles.title} numberOfLines={2}>{item.title}</Text>
          <View style={styles.metaRow}>
            <Ionicons name="location-outline" size={11} color={colors.muted} />
            <Text style={styles.metaText} numberOfLines={1}>
              {item.area || item.city}{item.distance_km != null ? ` · ${item.distance_km}km` : ''}
            </Text>
          </View>
        </View>
      </Pressable>
    );
  };

  return (
    <View style={styles.root} testID="market-screen">
      <SafeAreaView edges={['top']} style={styles.headerWrap}>
        <View style={styles.locRow}>
          <View style={styles.titleWrap}>
            <Text style={styles.title2}>Community Market</Text>
            <Text style={styles.subtitle}>Buy, sell, or give away nearby</Text>
          </View>
          <Pressable style={styles.gpsBtn} onPress={requestLocation} testID="market-gps">
            <Ionicons name="navigate" size={18} color={colors.brandPrimary} />
          </Pressable>
        </View>

        <View style={styles.searchBar}>
          <Ionicons name="search" size={18} color={colors.muted} />
          <TextInput
            testID="market-search"
            style={styles.searchInput}
            value={q}
            onChangeText={setQ}
            placeholder="Search items — e.g. sofa, bike, heater..."
            placeholderTextColor={colors.muted}
            onSubmitEditing={load}
            returnKeyType="search"
          />
          {q ? (
            <Pressable onPress={() => { setQ(''); setTimeout(load, 0); }} hitSlop={8}>
              <Ionicons name="close-circle" size={18} color={colors.muted} />
            </Pressable>
          ) : null}
        </View>

        <View style={styles.segmentRow}>
          {(['all', 'sell', 'giveaway'] as const).map(t => {
            const sel = listingType === t;
            const label = t === 'all' ? 'All' : t === 'sell' ? 'For sale' : 'Free stuff';
            return (
              <Pressable
                key={t}
                testID={`market-tab-${t}`}
                style={[styles.segItem, sel && styles.segItemSel]}
                onPress={() => setListingType(t)}
              >
                <Text style={[styles.segText, sel && styles.segTextSel]}>{label}</Text>
              </Pressable>
            );
          })}
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsRow}>
          {categories.map(c => {
            const selected = selectedCat === c.key;
            return (
              <Pressable
                key={c.key}
                testID={`market-cat-${c.key}`}
                onPress={() => setSelectedCat(c.key)}
                style={[styles.chip, selected && styles.chipSelected]}
              >
                <Ionicons name={(c.icon || 'apps-outline') as any} size={14}
                  color={selected ? colors.onBrandPrimary : colors.onSurfaceSecondary} />
                <Text style={[styles.chipText, selected && { color: colors.onBrandPrimary }]}>{c.label}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </SafeAreaView>

      {loading ? (
        <View style={styles.center}><ActivityIndicator color={colors.brandPrimary} /></View>
      ) : (
        <FlatList
          data={items}
          keyExtractor={(x) => x.listing_id}
          renderItem={renderItem}
          numColumns={2}
          columnWrapperStyle={{ gap: spacing.md, paddingHorizontal: spacing.lg }}
          contentContainerStyle={{ paddingTop: spacing.md, paddingBottom: 120, gap: spacing.md }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.brandPrimary} />}
          ListEmptyComponent={
            <View style={styles.empty} testID="market-empty">
              <Ionicons name="cube-outline" size={44} color={colors.muted} />
              <Text style={styles.emptyTitle}>Nothing listed yet</Text>
              <Text style={styles.emptySub}>Be the first to sell or give away in your neighborhood.</Text>
              <Pressable style={styles.emptyBtn} onPress={() => router.push('/post-item')} testID="market-empty-post">
                <Text style={styles.emptyBtnText}>Post an item</Text>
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
  headerWrap: {
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  locRow: { flexDirection: 'row', alignItems: 'center', paddingTop: spacing.sm, marginBottom: spacing.md },
  titleWrap: { flex: 1 },
  title2: { fontSize: typography.size.xxl, fontWeight: '700', color: colors.onSurface },
  subtitle: { fontSize: typography.size.sm, color: colors.onSurfaceTertiary, marginTop: 2 },
  gpsBtn: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: colors.brandTertiary,
    alignItems: 'center', justifyContent: 'center',
  },
  searchBar: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: colors.surfaceTertiary,
    borderRadius: radius.md, paddingHorizontal: spacing.md, height: 44,
    marginBottom: spacing.md,
  },
  searchInput: { flex: 1, marginHorizontal: spacing.sm, fontSize: typography.size.base, color: colors.onSurface },
  segmentRow: { flexDirection: 'row', backgroundColor: colors.surfaceTertiary, borderRadius: radius.pill, padding: 4, marginBottom: spacing.md },
  segItem: { flex: 1, paddingVertical: 8, borderRadius: radius.pill, alignItems: 'center' },
  segItemSel: { backgroundColor: colors.surfaceSecondary, ...shadows.soft },
  segText: { color: colors.onSurfaceTertiary, fontWeight: '600', fontSize: typography.size.sm },
  segTextSel: { color: colors.onSurface },
  chipsRow: { gap: spacing.sm, height: 44, alignItems: 'center' },
  chip: {
    flexShrink: 0, flexDirection: 'row', alignItems: 'center', gap: 6,
    paddingHorizontal: spacing.md, height: 36, borderRadius: radius.pill,
    backgroundColor: colors.surfaceTertiary, borderWidth: 1, borderColor: colors.border,
  },
  chipSelected: { backgroundColor: colors.brandPrimary, borderColor: colors.brandPrimary },
  chipText: { fontSize: typography.size.sm, color: colors.onSurfaceSecondary, fontWeight: '600' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  card: {
    flex: 1,
    backgroundColor: colors.surfaceSecondary,
    borderRadius: radius.lg,
    borderWidth: 1, borderColor: colors.border,
    overflow: 'hidden',
    ...shadows.soft,
  },
  photoBox: { width: '100%', aspectRatio: 1, backgroundColor: colors.surfaceTertiary, position: 'relative' },
  photo: { width: '100%', height: '100%' },
  freeBadge: {
    position: 'absolute', top: spacing.sm, left: spacing.sm,
    backgroundColor: colors.success, borderRadius: radius.pill,
    paddingHorizontal: 10, paddingVertical: 3,
  },
  freeBadgeText: { color: '#fff', fontWeight: '700', fontSize: 10, letterSpacing: 0.5 },
  cardBody: { padding: spacing.md },
  price: { fontSize: typography.size.lg, fontWeight: '700', color: colors.brandPrimary, marginBottom: 2 },
  title: { fontSize: typography.size.sm, color: colors.onSurface, fontWeight: '600' },
  metaRow: { flexDirection: 'row', alignItems: 'center', marginTop: spacing.xs, gap: 3 },
  metaText: { fontSize: 11, color: colors.muted, flexShrink: 1 },
  empty: { alignItems: 'center', paddingVertical: spacing.xxxl * 1.5, paddingHorizontal: spacing.xl },
  emptyTitle: { fontSize: typography.size.lg, fontWeight: '700', color: colors.onSurface, marginTop: spacing.md },
  emptySub: { color: colors.muted, fontSize: typography.size.base, marginTop: spacing.xs, textAlign: 'center' },
  emptyBtn: {
    marginTop: spacing.lg, backgroundColor: colors.brandPrimary,
    paddingVertical: 12, paddingHorizontal: spacing.xl, borderRadius: radius.pill,
  },
  emptyBtnText: { color: colors.onBrandPrimary, fontWeight: '700', fontSize: typography.size.base },
});
