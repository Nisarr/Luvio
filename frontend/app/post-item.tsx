import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import * as Location from 'expo-location';
import { useRouter } from 'expo-router';
import { Button } from '@/src/components/Button';
import { TextField } from '@/src/components/TextField';
import { apiFetch } from '@/src/api/client';
import { pickImage } from '@/src/api/images';
import { useAuth } from '@/src/context/AuthContext';
import { colors, radius, spacing, typography } from '@/src/theme/tokens';
import { LocationPickerModal, PickedLocation } from '@/src/components/LocationPickerModal';

const CATEGORIES = [
  { key: 'furniture', label: 'Furniture', icon: 'bed-outline' },
  { key: 'electronics', label: 'Electronics', icon: 'phone-portrait-outline' },
  { key: 'household', label: 'Household', icon: 'home-outline' },
  { key: 'clothing', label: 'Clothing', icon: 'shirt-outline' },
  { key: 'books', label: 'Books', icon: 'book-outline' },
  { key: 'kids', label: 'Kids & Baby', icon: 'happy-outline' },
  { key: 'sports', label: 'Sports', icon: 'bicycle-outline' },
  { key: 'garden', label: 'Garden', icon: 'leaf-outline' },
  { key: 'other', label: 'Other', icon: 'grid-outline' },
];

export default function PostItem() {
  const { token, user } = useAuth();
  const router = useRouter();
  const [listingType, setListingType] = useState<'sell' | 'giveaway'>('sell');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('furniture');
  const [price, setPrice] = useState('20');
  const [city, setCity] = useState('');
  const [area, setArea] = useState('');
  const [photos, setPhotos] = useState<string[]>([]);
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [posting, setPosting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);

  useEffect(() => {
    if (user) {
      if (user.city && !city) setCity(user.city);
      if (user.area && !area) setArea(user.area);
      if (user.lat != null && user.lng != null && !coords) {
        setCoords({ lat: user.lat as number, lng: user.lng as number });
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const requestLocation = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') { setError('Location permission denied'); return; }
      const pos = await Location.getCurrentPositionAsync({});
      setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
      const rev = await Location.reverseGeocodeAsync(pos.coords).catch(() => []);
      if (rev && rev[0]) {
        const r = rev[0];
        if (r.city && !city) setCity(r.city);
        if ((r.district || r.subregion) && !area) setArea(String(r.district || r.subregion || ''));
      }
    } catch { setError('Could not fetch location'); }
  };

  const addPhoto = async () => {
    if (photos.length >= 5) return;
    const img = await pickImage();
    if (img) setPhotos(p => [...p, img]);
  };
  const removePhoto = (i: number) => setPhotos(p => p.filter((_, idx) => idx !== i));

  const submit = async () => {
    setError(null);
    if (!title.trim() || !description.trim() || !city.trim() || !area.trim()) {
      setError('Please fill in all required fields'); return;
    }
    if (listingType === 'sell' && (isNaN(parseFloat(price)) || parseFloat(price) < 0)) {
      setError('Enter a valid price'); return;
    }
    setPosting(true);
    try {
      const listing = await apiFetch<any>('/listings', {
        method: 'POST', token: token || undefined,
        body: {
          title, description, category, city, area,
          lat: coords?.lat ?? null, lng: coords?.lng ?? null,
          listing_type: listingType,
          price: listingType === 'giveaway' ? 0 : parseFloat(price),
          photos,
        },
      });
      router.replace(`/listing/${listing.listing_id}`);
    } catch (e: any) {
      setError(e.message || 'Failed to post item');
    } finally { setPosting(false); }
  };

  return (
    <View style={styles.root} testID="post-item-screen">
      <SafeAreaView edges={['top']} style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={12} testID="post-item-back">
          <Ionicons name="chevron-back" size={26} color={colors.onSurface} />
        </Pressable>
        <Text style={styles.headerTitle}>Post an item</Text>
        <View style={{ width: 26 }} />
      </SafeAreaView>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: 160 }} keyboardShouldPersistTaps="handled">
          <Text style={styles.section}>Type</Text>
          <View style={styles.typeRow}>
            <Pressable
              testID="item-type-sell"
              style={[styles.typeOpt, listingType === 'sell' && styles.typeOptSel]}
              onPress={() => setListingType('sell')}
            >
              <Ionicons name="pricetag" size={20} color={listingType === 'sell' ? colors.onBrandPrimary : colors.onSurfaceSecondary} />
              <Text style={[styles.typeLabel, listingType === 'sell' && { color: colors.onBrandPrimary }]}>For sale</Text>
              <Text style={[styles.typeSub, listingType === 'sell' && { color: colors.onBrandPrimary }]}>Set a price</Text>
            </Pressable>
            <Pressable
              testID="item-type-giveaway"
              style={[styles.typeOpt, listingType === 'giveaway' && styles.typeOptSel]}
              onPress={() => setListingType('giveaway')}
            >
              <Ionicons name="gift" size={20} color={listingType === 'giveaway' ? colors.onBrandPrimary : colors.onSurfaceSecondary} />
              <Text style={[styles.typeLabel, listingType === 'giveaway' && { color: colors.onBrandPrimary }]}>Free</Text>
              <Text style={[styles.typeSub, listingType === 'giveaway' && { color: colors.onBrandPrimary }]}>Give it away</Text>
            </Pressable>
          </View>

          <Text style={styles.section}>Photos {photos.length ? `(${photos.length}/5)` : '(optional)'}</Text>
          <View style={styles.photosRow}>
            {photos.map((p, i) => (
              <View key={i} style={styles.photoWrap}>
                <Image source={p} style={styles.photo} />
                <Pressable style={styles.photoRemove} onPress={() => removePhoto(i)} testID={`item-photo-remove-${i}`}>
                  <Ionicons name="close" size={14} color="#fff" />
                </Pressable>
              </View>
            ))}
            {photos.length < 5 && (
              <Pressable style={styles.addPhoto} onPress={addPhoto} testID="item-add-photo">
                <Ionicons name="camera-outline" size={22} color={colors.onSurfaceSecondary} />
                <Text style={styles.addPhotoText}>Add</Text>
              </Pressable>
            )}
          </View>

          <Text style={styles.section}>Category</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsRow}>
            {CATEGORIES.map(c => {
              const sel = category === c.key;
              return (
                <Pressable
                  key={c.key}
                  testID={`item-cat-${c.key}`}
                  onPress={() => setCategory(c.key)}
                  style={[styles.chip, sel && styles.chipSel]}
                >
                  <Ionicons name={c.icon as any} size={14} color={sel ? colors.onBrandPrimary : colors.onSurfaceSecondary} />
                  <Text style={[styles.chipText, sel && { color: colors.onBrandPrimary }]}>{c.label}</Text>
                </Pressable>
              );
            })}
          </ScrollView>

          <View style={{ height: spacing.md }} />
          <TextField testID="item-title" label="Item name" value={title} onChangeText={setTitle} placeholder="e.g. Two-seater sofa" />
          <TextField
            testID="item-description"
            label="Description"
            value={description}
            onChangeText={setDescription}
            placeholder="Condition, size, why you're selling/giving away…"
            multiline
            numberOfLines={4}
            style={{ minHeight: 100, textAlignVertical: 'top' }}
          />
          {listingType === 'sell' && (
            <TextField testID="item-price" label="Price (USD)" value={price} onChangeText={setPrice} keyboardType="decimal-pad" placeholder="20" />
          )}
          <View style={styles.rowSplit}>
            <View style={{ flex: 1, marginRight: spacing.sm }}>
              <TextField testID="item-city" label="City" value={city} onChangeText={setCity} placeholder="Berlin" />
            </View>
            <View style={{ flex: 1, marginLeft: spacing.sm }}>
              <TextField testID="item-area" label="Area" value={area} onChangeText={setArea} placeholder="Kreuzberg" />
            </View>
          </View>

          <Pressable style={styles.pickerRow} onPress={() => setPickerOpen(true)} testID="item-open-picker">
            <View style={styles.pickerIcon}>
              <Ionicons name="map" size={18} color={colors.onBrandPrimary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.pickerTitle}>
                {coords ? 'Location pinned on map' : 'Pick location on map'}
              </Text>
              <Text style={styles.pickerSub}>
                {coords
                  ? `${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)} — tap to change`
                  : 'Tap the map, search an address, or use GPS'}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.muted} />
          </Pressable>

          <Pressable style={styles.gpsRow} onPress={requestLocation} testID="item-use-gps">
            <Ionicons name="navigate" size={16} color={colors.brandPrimary} />
            <Text style={styles.gpsText}>
              {coords ? 'Refresh from GPS' : 'Use my current location'}
            </Text>
          </Pressable>

          {error ? <Text style={styles.error} testID="item-error">{error}</Text> : null}
          <View style={{ height: spacing.md }} />
          <Button testID="item-submit" title={listingType === 'giveaway' ? 'Post as free' : 'Post for sale'} onPress={submit} loading={posting} />
        </ScrollView>
      </KeyboardAvoidingView>

      <LocationPickerModal
        visible={pickerOpen}
        initial={{ lat: coords?.lat ?? null, lng: coords?.lng ?? null, city, area }}
        onClose={() => setPickerOpen(false)}
        onConfirm={(loc: PickedLocation) => {
          setCoords({ lat: loc.lat, lng: loc.lng });
          if (loc.city) setCity(loc.city);
          if (loc.area) setArea(loc.area);
        }}
      />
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
  headerTitle: { fontSize: typography.size.lg, fontWeight: '700', color: colors.onSurface },
  section: { fontSize: typography.size.sm, fontWeight: '600', color: colors.onSurfaceSecondary, marginBottom: spacing.sm, marginTop: spacing.sm },
  typeRow: { flexDirection: 'row', gap: spacing.md, marginBottom: spacing.md },
  typeOpt: {
    flex: 1, padding: spacing.md, borderRadius: radius.md,
    borderWidth: 1.5, borderColor: colors.border,
    backgroundColor: colors.surfaceSecondary, alignItems: 'flex-start', gap: 4,
  },
  typeOptSel: { borderColor: colors.brandPrimary, backgroundColor: colors.brandPrimary },
  typeLabel: { fontSize: typography.size.base, fontWeight: '700', color: colors.onSurface, marginTop: 4 },
  typeSub: { fontSize: 11, color: colors.onSurfaceTertiary },
  photosRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.md },
  photoWrap: { position: 'relative', width: 88, height: 88 },
  photo: { width: 88, height: 88, borderRadius: radius.md },
  photoRemove: {
    position: 'absolute', top: 4, right: 4, width: 22, height: 22, borderRadius: 11,
    backgroundColor: 'rgba(0,0,0,0.6)', alignItems: 'center', justifyContent: 'center',
  },
  addPhoto: {
    width: 88, height: 88, borderRadius: radius.md,
    borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.borderStrong,
    alignItems: 'center', justifyContent: 'center', gap: 2,
  },
  addPhotoText: { color: colors.muted, fontSize: 11, fontWeight: '600' },
  chipsRow: { gap: spacing.sm, height: 44, alignItems: 'center' },
  chip: {
    flexShrink: 0, flexDirection: 'row', alignItems: 'center', gap: 6,
    paddingHorizontal: spacing.md, height: 36, borderRadius: radius.pill,
    backgroundColor: colors.surfaceTertiary, borderWidth: 1, borderColor: colors.border,
  },
  chipSel: { backgroundColor: colors.brandPrimary, borderColor: colors.brandPrimary },
  chipText: { fontSize: typography.size.sm, color: colors.onSurfaceSecondary, fontWeight: '600' },
  rowSplit: { flexDirection: 'row' },
  gpsRow: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: spacing.sm, marginBottom: spacing.md },
  pickerRow: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.sm,
    paddingHorizontal: spacing.md, paddingVertical: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1, borderColor: colors.border,
    backgroundColor: colors.surfaceSecondary,
    marginBottom: spacing.sm, marginTop: spacing.xs,
  },
  pickerIcon: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: colors.brandPrimary,
    alignItems: 'center', justifyContent: 'center',
  },
  pickerTitle: { fontSize: typography.size.base, fontWeight: '700', color: colors.onSurface },
  pickerSub: { fontSize: typography.size.sm, color: colors.onSurfaceSecondary, marginTop: 2 },
  gpsText: { color: colors.brandPrimary, fontWeight: '600', fontSize: typography.size.sm },
  error: { color: colors.error, marginTop: spacing.xs, fontSize: typography.size.sm },
});
