import React, { useCallback, useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, Modal, Pressable, TextInput,
  ActivityIndicator, ScrollView, Alert, Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { LuvioMap } from '@/src/components/LuvioMap';
import { geocodeSearch, GeocodeResult } from '@/src/utils/maps';
import { colors, radius, spacing, typography } from '@/src/theme/tokens';

export type PickedLocation = {
  lat: number;
  lng: number;
  city?: string;
  area?: string;
  address?: string;
};

type Props = {
  visible: boolean;
  initial?: { lat?: number | null; lng?: number | null; city?: string; area?: string } | null;
  onClose: () => void;
  onConfirm: (loc: PickedLocation) => void;
};

const DEFAULT_CENTER = { lat: 40.7128, lng: -74.006 };

/**
 * Cross-platform "drop-a-pin" location picker.
 * Users can: tap map (native only), use GPS, or search an address.
 * Reverse-geocodes selected point to fill city/area automatically.
 */
export function LocationPickerModal({ visible, initial, onClose, onConfirm }: Props) {
  const [center, setCenter] = useState<{ lat: number; lng: number }>(
    initial?.lat != null && initial?.lng != null ? { lat: initial.lat, lng: initial.lng } : DEFAULT_CENTER
  );
  const [pin, setPin] = useState<{ lat: number; lng: number } | null>(
    initial?.lat != null && initial?.lng != null ? { lat: initial.lat, lng: initial.lng } : null
  );
  const [city, setCity] = useState(initial?.city || '');
  const [area, setArea] = useState(initial?.area || '');
  const [address, setAddress] = useState('');
  const [search, setSearch] = useState('');
  const [suggestions, setSuggestions] = useState<GeocodeResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [reverseLoading, setReverseLoading] = useState(false);

  useEffect(() => {
    if (!visible) return;
    // If no initial location, try to get current position
    (async () => {
      if (initial?.lat != null && initial?.lng != null) return;
      try {
        const { status } = await Location.getForegroundPermissionsAsync();
        if (status === 'granted') {
          const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
          const p = { lat: pos.coords.latitude, lng: pos.coords.longitude };
          setCenter(p);
          setPin(p);
          void reverseFill(p.lat, p.lng);
        }
      } catch {}
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  const reverseFill = useCallback(async (lat: number, lng: number) => {
    setReverseLoading(true);
    try {
      const results = await Location.reverseGeocodeAsync({ latitude: lat, longitude: lng });
      const r = results?.[0];
      if (r) {
        if (r.city) setCity(r.city);
        else if (r.subregion) setCity(String(r.subregion));
        const a = r.district || r.subregion || r.name || '';
        if (a) setArea(String(a));
        const line = [r.name, r.street, r.district, r.city, r.region, r.country]
          .filter(Boolean).join(', ');
        setAddress(line);
      }
    } catch {}
    setReverseLoading(false);
  }, []);

  const useGPS = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission required', 'Please allow location access to use GPS.');
        return;
      }
      const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      const p = { lat: pos.coords.latitude, lng: pos.coords.longitude };
      setCenter(p);
      setPin(p);
      void reverseFill(p.lat, p.lng);
    } catch (e: any) {
      Alert.alert('Could not get location', e?.message || 'Try again.');
    }
  };

  const doSearch = async (text: string) => {
    setSearch(text);
    if (text.trim().length < 2) { setSuggestions([]); return; }
    setSearching(true);
    const res = await geocodeSearch(text);
    setSuggestions(res);
    setSearching(false);
  };

  const pickSuggestion = (s: GeocodeResult) => {
    const p = { lat: s.lat, lng: s.lng };
    setCenter(p);
    setPin(p);
    setAddress(s.display_name);
    // Best-effort city/area from display_name
    const parts = s.display_name.split(',').map((x) => x.trim());
    if (parts.length >= 2) {
      setArea(parts[0]);
      setCity(parts[1]);
    } else if (parts.length === 1) {
      setCity(parts[0]);
    }
    setSuggestions([]);
    setSearch(parts.slice(0, 2).join(', '));
    void reverseFill(s.lat, s.lng);
  };

  const onMapTap = (lat: number, lng: number) => {
    setPin({ lat, lng });
    void reverseFill(lat, lng);
  };

  const confirm = () => {
    if (!pin) {
      Alert.alert('No pin', 'Please drop a pin on the map, use GPS, or search an address.');
      return;
    }
    onConfirm({ lat: pin.lat, lng: pin.lng, city, area, address });
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <SafeAreaView style={styles.root} edges={['top']}>
        {/* Header */}
        <View style={styles.header}>
          <Pressable style={styles.iconBtn} onPress={onClose} testID="picker-close">
            <Ionicons name="close" size={22} color={colors.onSurface} />
          </Pressable>
          <Text style={styles.headerTitle}>Pick location</Text>
          <View style={{ width: 36 }} />
        </View>

        {/* Search */}
        <View style={styles.searchWrap}>
          <Ionicons name="search" size={16} color={colors.muted} />
          <TextInput
            testID="picker-search"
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
            <ScrollView keyboardShouldPersistTaps="handled" style={{ maxHeight: 220 }}>
              {suggestions.map((s, i) => (
                <Pressable key={i} style={styles.suggestion} onPress={() => pickSuggestion(s)}>
                  <Ionicons name="location-outline" size={14} color={colors.brandPrimary} />
                  <Text style={styles.suggestionText} numberOfLines={2}>{s.display_name}</Text>
                </Pressable>
              ))}
            </ScrollView>
          </View>
        ) : null}

        {/* GPS button */}
        <View style={styles.gpsBar}>
          <Pressable style={styles.gpsBtn} onPress={useGPS} testID="picker-use-gps">
            <Ionicons name="navigate" size={14} color={colors.brandPrimary} />
            <Text style={styles.gpsText}>Use my current location</Text>
          </Pressable>
          {Platform.OS !== 'web' ? (
            <Text style={styles.hint}>Tap on the map to drop a pin</Text>
          ) : (
            <Text style={styles.hint}>Search or use GPS</Text>
          )}
        </View>

        {/* Map */}
        <View style={styles.mapWrap}>
          <LuvioMap
            center={center}
            zoom={pin ? 15 : 12}
            pins={pin ? [{ id: 'pick', lat: pin.lat, lng: pin.lng, title: 'Selected', type: 'job' }] : []}
            onMapPress={onMapTap}
            showUserLocation
          />
          {pin ? (
            <View style={styles.coordsBadge}>
              <Ionicons name="location" size={12} color="#fff" />
              <Text style={styles.coordsText}>
                {pin.lat.toFixed(4)}, {pin.lng.toFixed(4)}
              </Text>
            </View>
          ) : null}
        </View>

        {/* Fields */}
        <View style={styles.fieldsWrap}>
          <View style={styles.field}>
            <Text style={styles.fieldLabel}>City</Text>
            <TextInput
              testID="picker-city"
              value={city}
              onChangeText={setCity}
              placeholder="e.g. Berlin"
              placeholderTextColor={colors.muted}
              style={styles.textInput}
            />
          </View>
          <View style={styles.field}>
            <Text style={styles.fieldLabel}>Area / Neighborhood</Text>
            <TextInput
              testID="picker-area"
              value={area}
              onChangeText={setArea}
              placeholder="e.g. Kreuzberg"
              placeholderTextColor={colors.muted}
              style={styles.textInput}
            />
          </View>
          {reverseLoading ? (
            <View style={styles.rowCenter}>
              <ActivityIndicator size="small" color={colors.brandPrimary} />
              <Text style={styles.hint}>Detecting address…</Text>
            </View>
          ) : address ? (
            <Text style={styles.addressLine} numberOfLines={2}>{address}</Text>
          ) : null}
        </View>

        {/* Actions */}
        <View style={styles.actions}>
          <Pressable style={styles.cancelBtn} onPress={onClose} testID="picker-cancel">
            <Text style={styles.cancelText}>Cancel</Text>
          </Pressable>
          <Pressable
            style={[styles.confirmBtn, !pin && styles.confirmBtnDisabled]}
            onPress={confirm}
            disabled={!pin}
            testID="picker-confirm"
          >
            <Ionicons name="checkmark-circle" size={18} color={colors.onBrandPrimary} />
            <Text style={styles.confirmText}>Use this location</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.surface },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: spacing.md, paddingVertical: spacing.sm,
    borderBottomWidth: 1, borderBottomColor: colors.divider,
  },
  headerTitle: { fontSize: typography.size.lg, fontWeight: '700', color: colors.onSurface },
  iconBtn: {
    width: 36, height: 36, borderRadius: 18,
    alignItems: 'center', justifyContent: 'center',
    backgroundColor: colors.surfaceTertiary,
  },
  searchWrap: {
    marginHorizontal: spacing.md, marginTop: spacing.sm,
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
  },
  suggestion: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    paddingHorizontal: spacing.md, paddingVertical: 10,
    borderBottomWidth: 1, borderBottomColor: colors.divider,
  },
  suggestionText: { flex: 1, color: colors.onSurface, fontSize: typography.size.sm },
  gpsBar: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: spacing.md, marginTop: spacing.sm,
  },
  gpsBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    paddingHorizontal: spacing.md, paddingVertical: 8,
    borderRadius: radius.pill,
    backgroundColor: colors.brandTertiary,
  },
  gpsText: { color: colors.onBrandTertiary, fontWeight: '700', fontSize: typography.size.sm },
  hint: { color: colors.muted, fontSize: 12 },
  mapWrap: {
    flex: 1, minHeight: 220,
    marginHorizontal: spacing.md, marginTop: spacing.sm,
    borderRadius: radius.md, overflow: 'hidden',
    borderWidth: 1, borderColor: colors.border,
    position: 'relative',
  },
  coordsBadge: {
    position: 'absolute', top: 8, left: 8,
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: colors.brandPrimary,
    paddingHorizontal: 8, paddingVertical: 4,
    borderRadius: 12,
  },
  coordsText: { color: '#fff', fontSize: 11, fontWeight: '700' },
  fieldsWrap: { paddingHorizontal: spacing.md, marginTop: spacing.md, gap: spacing.sm },
  field: { flex: 1 },
  fieldLabel: {
    fontSize: typography.size.sm, color: colors.onSurfaceSecondary,
    fontWeight: '600', marginBottom: 4,
  },
  textInput: {
    borderWidth: 1, borderColor: colors.border, borderRadius: radius.md,
    paddingHorizontal: spacing.md, paddingVertical: 10,
    fontSize: typography.size.base, color: colors.onSurface,
    backgroundColor: colors.surface,
  },
  rowCenter: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  addressLine: { color: colors.onSurfaceSecondary, fontSize: 12, marginTop: 2 },
  actions: {
    flexDirection: 'row', gap: spacing.sm,
    paddingHorizontal: spacing.md, paddingVertical: spacing.md,
    borderTopWidth: 1, borderTopColor: colors.divider,
    backgroundColor: colors.surfaceSecondary,
  },
  cancelBtn: {
    flex: 1, alignItems: 'center', justifyContent: 'center',
    paddingVertical: 12, borderRadius: radius.md,
    borderWidth: 1, borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  cancelText: { color: colors.onSurfaceSecondary, fontWeight: '700', fontSize: typography.size.base },
  confirmBtn: {
    flex: 2, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 6, paddingVertical: 12, borderRadius: radius.md,
    backgroundColor: colors.brandPrimary,
  },
  confirmBtnDisabled: { opacity: 0.5 },
  confirmText: { color: colors.onBrandPrimary, fontWeight: '700', fontSize: typography.size.base },
});
