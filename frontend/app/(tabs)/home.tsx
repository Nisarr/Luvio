import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, FlatList, Pressable, RefreshControl, TextInput, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { useRouter, useFocusEffect } from 'expo-router';
import { apiFetch } from '@/src/api/client';
import { useAuth } from '@/src/context/AuthContext';
import { JobCard, Job } from '@/src/components/JobCard';
import { colors, radius, spacing, typography, categoryIcons } from '@/src/theme/tokens';

type Category = { key: string; label: string; icon: string };
export default function Home() {
  const { token, user } = useAuth();
  const router = useRouter();
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCat, setSelectedCat] = useState<string>('All');
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [q, setQ] = useState('');
  const [locLabel, setLocLabel] = useState<string>('');
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [unread, setUnread] = useState<number>(0);
  const [radiusKm, setRadiusKm] = useState<number | null>(null);

  const cityFilter = user?.city || '';

  const load = useCallback(async () => {
    if (!token) return;
    const params = new URLSearchParams();
    if (cityFilter) params.append('city', cityFilter);
    if (selectedCat && selectedCat !== 'All') params.append('category', selectedCat);
    if (coords) { params.append('lat', String(coords.lat)); params.append('lng', String(coords.lng)); }
    if (coords && radiusKm) params.append('radius_km', String(radiusKm));
    if (q.trim()) params.append('q', q.trim());
    try {
      const data = await apiFetch<Job[]>(`/jobs?${params.toString()}`, { token });
      setJobs(data);
    } catch {
      setJobs([]);
    }
  }, [token, cityFilter, selectedCat, coords, radiusKm, q]);

  useEffect(() => {
    (async () => {
      try {
        const meta = await apiFetch<{ categories: Category[] }>('/meta/categories', { token: token || undefined });
        setCategories([{ key: 'All', label: 'All', icon: 'apps-outline' }, ...meta.categories]);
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
    // load unread notif count
    if (token) {
      apiFetch<{ unread: number }>('/notifications', { token })
        .then(d => setUnread(d.unread || 0))
        .catch(() => {});
    }
  }, [load, token]));

  const requestLocation = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') return;
      const pos = await Location.getCurrentPositionAsync({});
      setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
      const rev = await Location.reverseGeocodeAsync(pos.coords).catch(() => []);
      if (rev && rev[0]) {
        const r = rev[0];
        setLocLabel(`${r.district || r.subregion || r.city || ''}${r.city ? `, ${r.city}` : ''}`.trim());
      }
    } catch {}
  };

  const onRefresh = async () => { setRefreshing(true); await load(); setRefreshing(false); };

  const locText = useMemo(() => {
    return cityFilter || locLabel || 'Set your city';
  }, [cityFilter, locLabel]);

  return (
    <View style={styles.root}>
      <SafeAreaView edges={['top']} style={styles.headerWrap}>
        <View style={styles.locRow}>
          <Pressable
            style={styles.locBtn}
            onPress={() => (user?.city ? router.push('/(tabs)/profile') : requestLocation())}
            testID="home-location-button"
          >
            <Ionicons name="location" size={18} color={colors.brandPrimary} />
            <Text style={styles.locText} numberOfLines={1}>{locText}</Text>
            <Ionicons name="chevron-down" size={16} color={colors.onSurfaceSecondary} />
          </Pressable>
          <Pressable style={styles.gpsBtn} onPress={requestLocation} testID="home-use-gps">
            <Ionicons name="navigate" size={18} color={colors.brandPrimary} />
          </Pressable>
          <Pressable
            style={styles.gpsBtn}
            onPress={() => router.push('/map' as any)}
            testID="home-map-btn"
          >
            <Ionicons name="map-outline" size={18} color={colors.brandPrimary} />
          </Pressable>
          <Pressable
            style={styles.gpsBtn}
            onPress={() => router.push('/notifications')}
            testID="home-notif-btn"
          >
            <Ionicons name="notifications-outline" size={18} color={colors.brandPrimary} />
            {unread > 0 && (
              <View style={styles.unreadDot}>
                <Text style={styles.unreadText}>{unread > 9 ? '9+' : String(unread)}</Text>
              </View>
            )}
          </Pressable>
        </View>

        <View style={styles.searchBar}>
          <Ionicons name="search" size={18} color={colors.muted} />
          <TextInput
            testID="home-search-input"
            style={styles.searchInput}
            value={q}
            onChangeText={setQ}
            placeholder="Search jobs — e.g. cleaning, moving..."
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

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipsRow}
        >
          {categories.map(c => {
            const selected = selectedCat === c.key;
            return (
              <Pressable
                key={c.key}
                testID={`home-cat-${c.key}`}
                onPress={() => setSelectedCat(c.key)}
                style={[styles.chip, selected && styles.chipSelected]}
              >
                <Ionicons
                  name={(c.icon || categoryIcons[c.key] || 'apps-outline') as any}
                  size={14}
                  color={selected ? colors.onBrandPrimary : colors.onSurfaceSecondary}
                />
                <Text style={[styles.chipText, selected && { color: colors.onBrandPrimary }]}>{c.label}</Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {coords ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipsRow}
          >
            {([null, 1, 5, 10, 20] as const).map((r) => {
              const sel = radiusKm === r;
              const label = r === null ? 'Any distance' : `${r} km`;
              return (
                <Pressable
                  key={String(r)}
                  testID={`home-radius-${r === null ? 'any' : r}`}
                  onPress={() => setRadiusKm(r)}
                  style={[styles.distChip, sel && styles.distChipSel]}
                >
                  <Ionicons
                    name="location-outline"
                    size={12}
                    color={sel ? colors.onBrandPrimary : colors.onSurfaceSecondary}
                  />
                  <Text style={[styles.distChipText, sel && { color: colors.onBrandPrimary }]}>{label}</Text>
                </Pressable>
              );
            })}
          </ScrollView>
        ) : null}
      </SafeAreaView>

      {loading ? (
        <View style={styles.loadingWrap}><ActivityIndicator color={colors.brandPrimary} /></View>
      ) : (
        <FlatList
          data={jobs}
          keyExtractor={(j) => j.job_id}
          renderItem={({ item }) => (
            <JobCard
              testID={`job-card-${item.job_id}`}
              job={item}
              onPress={() => router.push(`/job/${item.job_id}`)}
            />
          )}
          ListHeaderComponent={
            <View style={{ marginBottom: spacing.md }}>
              <Text style={styles.heroTitle}>Connect with your community</Text>
              <Text style={styles.heroSub}>Find work, get help, buy, sell, or give away.</Text>
              <View style={styles.discoveryGrid}>
                <Pressable
                  style={[styles.discoveryCard, { backgroundColor: '#E7F0EA' }]}
                  onPress={() => { setSelectedCat('All'); load(); }}
                  testID="disc-find-work"
                >
                  <View style={[styles.discoveryIcon, { backgroundColor: '#4E7A3A' }]}>
                    <Ionicons name="briefcase" size={18} color="#FFF" />
                  </View>
                  <Text style={styles.discoveryTitle}>Find Work</Text>
                  <Text style={styles.discoverySub}>Jobs near you</Text>
                </Pressable>
                <Pressable
                  style={[styles.discoveryCard, { backgroundColor: '#FFF3E4' }]}
                  onPress={() => router.push('/post-job' as any)}
                  testID="disc-get-help"
                >
                  <View style={[styles.discoveryIcon, { backgroundColor: '#E07A2B' }]}>
                    <Ionicons name="hand-right" size={18} color="#FFF" />
                  </View>
                  <Text style={styles.discoveryTitle}>Get Help</Text>
                  <Text style={styles.discoverySub}>Post a small job</Text>
                </Pressable>
                <Pressable
                  style={[styles.discoveryCard, { backgroundColor: '#FFF9DB' }]}
                  onPress={() => router.push('/(tabs)/market' as any)}
                  testID="disc-buy-sell"
                >
                  <View style={[styles.discoveryIcon, { backgroundColor: '#C69C1F' }]}>
                    <Ionicons name="storefront" size={18} color="#FFF" />
                  </View>
                  <Text style={styles.discoveryTitle}>Buy & Sell</Text>
                  <Text style={styles.discoverySub}>Local marketplace</Text>
                </Pressable>
                <Pressable
                  style={[styles.discoveryCard, { backgroundColor: '#EDE7FF' }]}
                  onPress={() => router.push('/post-item?type=giveaway' as any)}
                  testID="disc-give-away"
                >
                  <View style={[styles.discoveryIcon, { backgroundColor: '#6E4CFF' }]}>
                    <Ionicons name="gift" size={18} color="#FFF" />
                  </View>
                  <Text style={styles.discoveryTitle}>Give Away</Text>
                  <Text style={styles.discoverySub}>Share for free</Text>
                </Pressable>
              </View>

              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Jobs near you</Text>
                <Pressable onPress={() => router.push('/map' as any)}>
                  <Text style={styles.sectionLink}>View on map ›</Text>
                </Pressable>
              </View>
            </View>
          }
          contentContainerStyle={{ padding: spacing.lg, paddingBottom: 120 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.brandPrimary} />}
          ListEmptyComponent={
            <View style={styles.empty} testID="home-empty">
              <Ionicons name="briefcase-outline" size={44} color={colors.muted} />
              <Text style={styles.emptyTitle}>No jobs found nearby yet</Text>
              <Text style={styles.emptySub}>Be the first to post a small job in your area.</Text>
              <Pressable style={styles.emptyBtn} onPress={() => router.push('/(tabs)/post')} testID="home-empty-post">
                <Text style={styles.emptyBtnText}>Post a Job</Text>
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
    paddingBottom: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  locRow: { flexDirection: 'row', alignItems: 'center', paddingTop: spacing.sm, marginBottom: spacing.md },
  locBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center',
    backgroundColor: colors.brandTertiary,
    paddingVertical: 10, paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
  },
  locText: {
    flex: 1, marginHorizontal: spacing.xs,
    fontSize: typography.size.base, color: colors.onSurface, fontWeight: '600',
  },
  gpsBtn: {
    width: 40, height: 40, borderRadius: 20, marginLeft: spacing.sm,
    backgroundColor: colors.brandTertiary,
    alignItems: 'center', justifyContent: 'center',
    position: 'relative',
  },
  unreadDot: {
    position: 'absolute', top: -2, right: -2, minWidth: 16, height: 16, borderRadius: 8,
    backgroundColor: colors.error, paddingHorizontal: 3,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 2, borderColor: colors.surface,
  },
  unreadText: { color: '#fff', fontSize: 9, fontWeight: '700' },
  searchBar: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: colors.surfaceTertiary,
    borderRadius: radius.md, paddingHorizontal: spacing.md, height: 44,
    marginBottom: spacing.md,
  },
  searchInput: { flex: 1, marginHorizontal: spacing.sm, fontSize: typography.size.base, color: colors.onSurface },
  chipsRow: { gap: spacing.sm, paddingHorizontal: spacing.xs, height: 40, alignItems: 'center' },
  chip: {
    flexShrink: 0,
    flexDirection: 'row', alignItems: 'center', gap: 6,
    paddingHorizontal: spacing.md, height: 36,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceTertiary,
    borderWidth: 1, borderColor: colors.border,
  },
  chipSelected: { backgroundColor: colors.brandPrimary, borderColor: colors.brandPrimary },
  chipText: { fontSize: typography.size.sm, color: colors.onSurfaceSecondary, fontWeight: '600' },
  distChip: {
    flexShrink: 0,
    flexDirection: 'row', alignItems: 'center', gap: 4,
    paddingHorizontal: spacing.md, height: 30,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1, borderColor: colors.border,
  },
  distChipSel: { backgroundColor: colors.brandPrimary, borderColor: colors.brandPrimary },
  distChipText: { fontSize: 12, color: colors.onSurfaceSecondary, fontWeight: '700' },
  loadingWrap: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  empty: { alignItems: 'center', paddingVertical: spacing.xxxl },
  emptyTitle: {
    fontSize: typography.size.lg, fontWeight: '700', color: colors.onSurface,
    marginTop: spacing.md,
  },
  emptySub: { color: colors.muted, fontSize: typography.size.base, marginTop: spacing.xs, textAlign: 'center' },
  emptyBtn: {
    marginTop: spacing.lg,
    backgroundColor: colors.brandPrimary,
    paddingVertical: 12, paddingHorizontal: spacing.xl, borderRadius: radius.pill,
  },
  emptyBtnText: { color: colors.onBrandPrimary, fontWeight: '700', fontSize: typography.size.base },
  heroTitle: {
    fontSize: typography.size.xxl, fontWeight: '800',
    color: colors.onSurface, marginBottom: 4,
  },
  heroSub: {
    fontSize: typography.size.base, color: colors.onSurfaceSecondary,
    marginBottom: spacing.md,
  },
  discoveryGrid: {
    flexDirection: 'row', flexWrap: 'wrap',
    justifyContent: 'space-between', rowGap: spacing.sm,
  },
  discoveryCard: {
    width: '48%',
    padding: spacing.md,
    borderRadius: radius.lg,
    minHeight: 92,
  },
  discoveryIcon: {
    width: 34, height: 34, borderRadius: 17,
    alignItems: 'center', justifyContent: 'center',
    marginBottom: 6,
  },
  discoveryTitle: {
    fontSize: typography.size.base, fontWeight: '800',
    color: colors.onSurface,
  },
  discoverySub: {
    fontSize: 12, color: colors.onSurfaceSecondary, marginTop: 2,
  },
  sectionHeader: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    marginTop: spacing.lg, marginBottom: spacing.sm,
  },
  sectionTitle: {
    fontSize: typography.size.lg, fontWeight: '700', color: colors.onSurface,
  },
  sectionLink: {
    fontSize: typography.size.sm, color: colors.brandPrimary, fontWeight: '700',
  },
});
