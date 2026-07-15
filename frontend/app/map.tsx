import React, { useEffect, useMemo, useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, Pressable, ActivityIndicator, TextInput,
  ScrollView, Alert, Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Stack, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { LuvioMap, MapPin } from '@/src/components/LuvioMap';
import { apiFetch } from '@/src/api/client';
import { useAuth } from '@/src/context/AuthContext';
import { colors, radius, spacing, typography } from '@/src/theme/tokens';
import { geocodeSearch, GeocodeResult, openDirections } from '@/src/utils/maps';
import { formatMoney } from '@/src/utils/currency';

type Job = {
  job_id: string; title: string; category: string; budget?: number; currency?: string;
  city?: string; area?: string; lat?: number; lng?: number; distance_km?: number;
};
type Listing = {
  listing_id: string; title: string; listing_type: 'sell' | 'giveaway';
  price?: number; currency?: string; city?: string; lat?: number; lng?: number; distance_km?: number;
};

type Tab = 'jobs' | 'market';
const RADII = [1, 5, 10, 20];
const DEFAULT_CENTER = { lat: 40.7128, lng: -74.006 }; // NYC — safe fallback

export default function MapScreen() {
  const router = useRouter();
  const { token } = useAuth();
  const [tab, setTab] = useState<Tab>('jobs');
  const [radius_km, setRadiusKm] = useState<number | null>(5);
  const [me, setMe] = useState<{ lat: number; lng: number } | null>(null);
  const [center, setCenter] = useState<{ lat: number; lng: number }>(DEFAULT_CENTER);
  const [loading, setLoading] = useState(true);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [listings, setListings] = useState<Listing[]>([]);
  const [selected, setSelected] = useState<MapPin | null>(null);
  const [search, setSearch] = useState('');
  const [suggestions, setSuggestions] = useState<GeocodeResult[]>([]);
  const [searching, setSearching] = useState(false);

  // Get current location
  useEffect(() => {
    (async () => {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status === 'granted') {
          const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
          const p = { lat: pos.coords.latitude, lng: pos.coords.longitude };
          setMe(p); setCenter(p);
        }
      } catch {}
    })();
  }, []);

  const load = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const c = me || center;
      const qp = new URLSearchParams();
      qp.set('lat', String(c.lat));
      qp.set('lng', String(c.lng));
      if (radius_km) qp.set('radius_km', String(radius_km));
      if (tab === 'jobs') {
        const data = await apiFetch<Job[]>(`/jobs?${qp.toString()}`, { token });
        setJobs(data.filter((j) => j.lat && j.lng));
      } else {
        const data = await apiFetch<Listing[]>(`/listings?${qp.toString()}`, { token });
        setListings(data.filter((l) => l.lat && l.lng));
      }
    } catch (e: any) {
      Alert.alert('Load failed', e?.message || 'Could not fetch results.');
    } finally {
      setLoading(false);
    }
  }, [token, tab, radius_km, me, center]);

  useEffect(() => { void load(); }, [load]);

  const pins: MapPin[] = useMemo(() => {
    const arr: MapPin[] = [];
    if (me) arr.push({ id: 'me', lat: me.lat, lng: me.lng, title: 'You', type: 'me' });
    if (tab === 'jobs') {
      for (const j of jobs) arr.push({
        id: j.job_id, lat: j.lat!, lng: j.lng!, title: j.title, type: 'job',
      });
    } else {
      for (const l of listings) arr.push({
        id: l.listing_id, lat: l.lat!, lng: l.lng!, title: l.title,
        type: l.listing_type === 'giveaway' ? 'giveaway' : 'sell',
      });
    }
    return arr;
  }, [tab, jobs, listings, me]);

  const doSearch = async (text: string) => {
    setSearch(text);
    if (text.trim().length < 2) { setSuggestions([]); return; }
    setSearching(true);
    const res = await geocodeSearch(text);
    setSuggestions(res);
    setSearching(false);
  };

  const pickSuggestion = (s: GeocodeResult) => {
    setCenter({ lat: s.lat, lng: s.lng });
    setSearch(s.display_name.split(',').slice(0, 2).join(','));
    setSuggestions([]);
  };

  const openDetails = (pin: MapPin) => {
    if (pin.type === 'me') return;
    if (tab === 'jobs') router.push(`/job/${pin.id}` as any);
    else router.push(`/listing/${pin.id}` as any);
  };

  const selectedItem = useMemo(() => {
    if (!selected) return null;
    if (tab === 'jobs') return jobs.find((j) => j.job_id === selected.id);
    return listings.find((l) => l.listing_id === selected.id);
  }, [selected, tab, jobs, listings]);

  const count = tab === 'jobs' ? jobs.length : listings.length;

  return (
    <View style={styles.root}>
      <Stack.Screen options={{ headerShown: false }} />
      <SafeAreaView edges={['top']} style={styles.headerWrap}>
        <View style={styles.headerRow}>
          <Pressable style={styles.iconBtn} onPress={() => router.back()} testID="map-back">
            <Ionicons name="chevron-back" size={22} color={colors.onSurface} />
          </Pressable>
          <Text style={styles.headerTitle}>Map</Text>
          <Pressable
            style={styles.iconBtn}
            onPress={() => (me ? setCenter(me) : Alert.alert('Location off', 'Enable location to center on you.'))}
            testID="map-recenter"
          >
            <Ionicons name="locate" size={20} color={colors.brandPrimary} />
          </Pressable>
        </View>

        {/* Search bar */}
        <View style={styles.searchWrap}>
          <Ionicons name="search" size={16} color={colors.muted} />
          <TextInput
            testID="map-search"
            style={styles.searchInput}
            value={search}
            onChangeText={doSearch}
            placeholder="Search a city, town, address…"
            placeholderTextColor={colors.muted}
            returnKeyType="search"
          />
          {searching ? <ActivityIndicator size="small" /> : null}
          {search.length > 0 ? (
            <Pressable onPress={() => { setSearch(''); setSuggestions([]); }} hitSlop={10}>
              <Ionicons name="close-circle" size={16} color={colors.muted} />
            </Pressable>
          ) : null}
        </View>

        {suggestions.length > 0 ? (
          <View style={styles.suggestionsWrap}>
            {suggestions.map((s, i) => (
              <Pressable key={i} style={styles.suggestion} onPress={() => pickSuggestion(s)}>
                <Ionicons name="location-outline" size={14} color={colors.brandPrimary} />
                <Text style={styles.suggestionText} numberOfLines={1}>{s.display_name}</Text>
              </Pressable>
            ))}
          </View>
        ) : null}

        {/* Type + radius chips */}
        <View style={styles.chipsRow}>
          {(['jobs', 'market'] as Tab[]).map((k) => (
            <Pressable key={k}
              style={[styles.tabChip, tab === k && styles.tabChipSel]}
              onPress={() => setTab(k)}
              testID={`map-tab-${k}`}
            >
              <Ionicons
                name={k === 'jobs' ? 'briefcase' : 'storefront'}
                size={13}
                color={tab === k ? colors.onBrandPrimary : colors.onSurfaceSecondary}
              />
              <Text style={[styles.tabChipText, tab === k && { color: colors.onBrandPrimary }]}>
                {k === 'jobs' ? 'Jobs' : 'Market'}
              </Text>
            </Pressable>
          ))}
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.radiusScroll}>
          <View style={styles.chipsRow}>
            <Pressable
              style={[styles.radiusChip, radius_km === null && styles.radiusChipSel]}
              onPress={() => setRadiusKm(null)}
              testID="map-radius-any"
            >
              <Text style={[styles.radiusChipText, radius_km === null && { color: colors.onBrandPrimary }]}>Any distance</Text>
            </Pressable>
            {RADII.map((r) => (
              <Pressable key={r}
                style={[styles.radiusChip, radius_km === r && styles.radiusChipSel]}
                onPress={() => setRadiusKm(r)}
                testID={`map-radius-${r}`}
              >
                <Text style={[styles.radiusChipText, radius_km === r && { color: colors.onBrandPrimary }]}>
                  {r} km
                </Text>
              </Pressable>
            ))}
          </View>
        </ScrollView>
      </SafeAreaView>

      {/* Map area */}
      <View style={styles.mapArea}>
        <LuvioMap
          center={center}
          zoom={radius_km ? Math.max(11, 15 - Math.log2(radius_km)) : 12}
          pins={pins}
          onPinPress={setSelected}
          showUserLocation
        />
        {loading ? (
          <View style={styles.loadingBadge}>
            <ActivityIndicator color="#fff" size="small" />
            <Text style={styles.loadingBadgeText}>Loading…</Text>
          </View>
        ) : (
          <View style={styles.countBadge}>
            <Ionicons name={tab === 'jobs' ? 'briefcase' : 'storefront'} size={12} color="#fff" />
            <Text style={styles.countBadgeText}>{count} nearby</Text>
          </View>
        )}
      </View>

      {/* Selected pin card */}
      {selected && selectedItem ? (
        <View style={styles.card} testID="map-selected-card">
          <View style={{ flex: 1 }}>
            <Text style={styles.cardTitle} numberOfLines={1}>{(selectedItem as any).title}</Text>
            <Text style={styles.cardSub} numberOfLines={1}>
              {tab === 'jobs'
                ? `${(selectedItem as Job).category || 'Job'} · ${(selectedItem as Job).budget ? formatMoney((selectedItem as Job).budget, (selectedItem as Job).currency || 'USD') : 'Open'}`
                : (selectedItem as Listing).listing_type === 'giveaway'
                  ? 'FREE'
                  : formatMoney((selectedItem as Listing).price ?? 0, (selectedItem as Listing).currency || 'USD')}
              {selectedItem?.distance_km != null ? ` · ${selectedItem.distance_km} km` : ''}
            </Text>
          </View>
          <Pressable
            style={styles.cardActionSecondary}
            onPress={() => openDirections(selected.lat, selected.lng, selected.title)}
            testID="map-directions"
          >
            <Ionicons name="navigate" size={16} color={colors.brandPrimary} />
          </Pressable>
          <Pressable style={styles.cardActionPrimary} onPress={() => openDetails(selected)} testID="map-open-details">
            <Text style={styles.cardActionPrimaryText}>Open</Text>
          </Pressable>
          <Pressable style={styles.cardClose} onPress={() => setSelected(null)}>
            <Ionicons name="close" size={16} color={colors.muted} />
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.surface },
  headerWrap: {
    backgroundColor: colors.surfaceSecondary,
    borderBottomWidth: 1, borderBottomColor: colors.divider,
    paddingBottom: spacing.sm,
  },
  headerRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: spacing.md, paddingVertical: spacing.xs,
  },
  headerTitle: { fontSize: typography.size.lg, fontWeight: '700', color: colors.onSurface },
  iconBtn: {
    width: 36, height: 36, borderRadius: 18,
    alignItems: 'center', justifyContent: 'center',
    backgroundColor: colors.surfaceTertiary,
  },
  searchWrap: {
    marginHorizontal: spacing.md, marginTop: spacing.xs,
    flexDirection: 'row', alignItems: 'center', gap: 8,
    borderWidth: 1, borderColor: colors.border, borderRadius: radius.pill,
    paddingHorizontal: spacing.md, paddingVertical: 6,
    backgroundColor: colors.surface,
  },
  searchInput: { flex: 1, fontSize: typography.size.base, color: colors.onSurface, paddingVertical: 4 },
  suggestionsWrap: {
    marginHorizontal: spacing.md, marginTop: 4,
    backgroundColor: colors.surface, borderRadius: radius.md,
    borderWidth: 1, borderColor: colors.border,
    ...Platform.select({
      ios: { shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 6, shadowOffset: { width: 0, height: 2 } },
      android: { elevation: 2 },
    }),
  },
  suggestion: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    paddingHorizontal: spacing.md, paddingVertical: 8,
    borderBottomWidth: 1, borderBottomColor: colors.divider,
  },
  suggestionText: { flex: 1, color: colors.onSurface, fontSize: typography.size.sm },
  chipsRow: { flexDirection: 'row', gap: spacing.sm, paddingHorizontal: spacing.md, marginTop: spacing.sm, alignItems: 'center' },
  tabChip: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    paddingHorizontal: spacing.md, paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceTertiary,
    borderWidth: 1, borderColor: colors.border,
  },
  tabChipSel: { backgroundColor: colors.brandPrimary, borderColor: colors.brandPrimary },
  tabChipText: { fontSize: typography.size.sm, color: colors.onSurfaceSecondary, fontWeight: '600' },
  radiusScroll: { marginTop: 4 },
  radiusChip: {
    paddingHorizontal: spacing.md, paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceTertiary,
    borderWidth: 1, borderColor: colors.border,
  },
  radiusChipSel: { backgroundColor: colors.brandPrimary, borderColor: colors.brandPrimary },
  radiusChipText: { fontSize: typography.size.sm, color: colors.onSurfaceSecondary, fontWeight: '600' },
  mapArea: { flex: 1, position: 'relative' },
  loadingBadge: {
    position: 'absolute', top: 12, alignSelf: 'center',
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: 'rgba(32,38,31,0.85)',
    paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16,
  },
  loadingBadgeText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  countBadge: {
    position: 'absolute', top: 12, alignSelf: 'center',
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: colors.brandPrimary,
    paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12,
  },
  countBadgeText: { color: '#fff', fontSize: 11, fontWeight: '800' },
  card: {
    position: 'absolute', left: spacing.md, right: spacing.md, bottom: spacing.md + 12,
    backgroundColor: colors.surfaceSecondary,
    borderRadius: radius.lg,
    padding: spacing.md,
    flexDirection: 'row', alignItems: 'center', gap: 8,
    borderWidth: 1, borderColor: colors.border,
    ...Platform.select({
      ios: { shadowColor: '#000', shadowOpacity: 0.15, shadowRadius: 12, shadowOffset: { width: 0, height: 6 } },
      android: { elevation: 6 },
    }),
  },
  cardTitle: { fontSize: typography.size.base, fontWeight: '700', color: colors.onSurface },
  cardSub: { fontSize: typography.size.sm, color: colors.onSurfaceSecondary, marginTop: 2 },
  cardActionSecondary: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: colors.surfaceTertiary,
    alignItems: 'center', justifyContent: 'center',
  },
  cardActionPrimary: {
    backgroundColor: colors.brandPrimary,
    borderRadius: radius.pill,
    paddingHorizontal: 14, paddingVertical: 10,
  },
  cardActionPrimaryText: { color: colors.onBrandPrimary, fontWeight: '700', fontSize: typography.size.sm },
  cardClose: {
    position: 'absolute', top: 6, right: 8,
    width: 22, height: 22, borderRadius: 11,
    alignItems: 'center', justifyContent: 'center',
    backgroundColor: colors.surfaceTertiary,
  },
});
