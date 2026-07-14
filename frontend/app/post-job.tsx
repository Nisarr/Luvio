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
import { colors, radius, spacing, typography, categoryIcons } from '@/src/theme/tokens';
import { LocationPickerModal, PickedLocation } from '@/src/components/LocationPickerModal';

const CATEGORIES = [
  { key: 'cleaning', label: 'Cleaning' },
  { key: 'gardening', label: 'Gardening' },
  { key: 'moving', label: 'Moving' },
  { key: 'repairs', label: 'Repairs' },
  { key: 'delivery', label: 'Delivery' },
  { key: 'assembly', label: 'Assembly' },
  { key: 'petcare', label: 'Pet Care' },
  { key: 'tutoring', label: 'Tutoring' },
  { key: 'other', label: 'Other' },
];

export default function PostJob() {
  const { token, user } = useAuth();
  const router = useRouter();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('cleaning');
  const [city, setCity] = useState('');
  const [area, setArea] = useState('');
  const [hours, setHours] = useState('2');
  const [budget, setBudget] = useState('50');
  const [dateTime, setDateTime] = useState('');
  const [notes, setNotes] = useState('');
  const [photos, setPhotos] = useState<string[]>([]);
  const [paymentMethod, setPaymentMethod] = useState<'online' | 'cash'>('online');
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
        if ((r.district || r.subregion || r.name) && !area) setArea(String(r.district || r.subregion || r.name || ''));
      }
    } catch {
      setError('Could not fetch location');
    }
  };

  const addPhoto = async () => {
    if (photos.length >= 4) return;
    const img = await pickImage();
    if (img) setPhotos(p => [...p, img]);
  };

  const removePhoto = (idx: number) => setPhotos(p => p.filter((_, i) => i !== idx));

  const submit = async () => {
    setError(null);
    if (!title.trim() || !description.trim() || !city.trim() || !area.trim() || !dateTime.trim()) {
      setError('Please fill in all required fields'); return;
    }
    const h = parseFloat(hours), b = parseFloat(budget);
    if (isNaN(h) || h <= 0) { setError('Enter valid hours'); return; }
    if (isNaN(b) || b <= 0) { setError('Enter valid budget'); return; }
    setPosting(true);
    try {
      const job = await apiFetch<any>('/jobs', {
        method: 'POST', token: token || undefined,
        body: {
          title, description, category, city, area,
          lat: coords?.lat ?? null, lng: coords?.lng ?? null,
          date_time: dateTime, hours: h, budget: b, currency: 'USD',
          photos, notes, payment_method: paymentMethod,
        },
      });
      setTitle(''); setDescription(''); setDateTime(''); setPhotos([]); setNotes('');
      router.push(`/job/${job.job_id}`);
    } catch (e: any) {
      setError(e.message || 'Failed to post job');
    } finally {
      setPosting(false);
    }
  };

  return (
    <View style={styles.root} testID="post-job-screen">
      <SafeAreaView edges={['top']} style={styles.header}>
        <Text style={styles.h1}>Post a Job</Text>
        <Text style={styles.sub}>Get help from someone nearby in minutes.</Text>
      </SafeAreaView>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: 160 }} keyboardShouldPersistTaps="handled">
          <Text style={styles.section}>Category</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsRow}>
            {CATEGORIES.map(c => {
              const sel = category === c.key;
              return (
                <Pressable
                  key={c.key}
                  testID={`post-cat-${c.key}`}
                  onPress={() => setCategory(c.key)}
                  style={[styles.chip, sel && styles.chipSel]}
                >
                  <Ionicons name={(categoryIcons[c.key] || 'grid-outline') as any} size={14}
                    color={sel ? colors.onBrandPrimary : colors.onSurfaceSecondary} />
                  <Text style={[styles.chipText, sel && { color: colors.onBrandPrimary }]}>{c.label}</Text>
                </Pressable>
              );
            })}
          </ScrollView>

          <View style={{ height: spacing.md }} />
          <TextField testID="post-title" label="Title" value={title} onChangeText={setTitle} placeholder="e.g. Help moving a couch to 3rd floor" />
          <TextField
            testID="post-description"
            label="Description"
            value={description}
            onChangeText={setDescription}
            placeholder="Describe the work, tools needed, access, etc."
            multiline
            numberOfLines={4}
            style={{ minHeight: 100, textAlignVertical: 'top' }}
          />

          <Text style={styles.section}>Photos (optional)</Text>
          <View style={styles.photosRow}>
            {photos.map((p, i) => (
              <View key={i} style={styles.photoWrap}>
                <Image source={p} style={styles.photo} />
                <Pressable style={styles.photoRemove} onPress={() => removePhoto(i)} testID={`post-photo-remove-${i}`}>
                  <Ionicons name="close" size={14} color={colors.onBrandPrimary} />
                </Pressable>
              </View>
            ))}
            {photos.length < 4 && (
              <Pressable style={styles.addPhoto} onPress={addPhoto} testID="post-add-photo">
                <Ionicons name="camera-outline" size={22} color={colors.onSurfaceSecondary} />
                <Text style={styles.addPhotoText}>Add photo</Text>
              </Pressable>
            )}
          </View>

          <View style={styles.rowSplit}>
            <View style={{ flex: 1, marginRight: spacing.sm }}>
              <TextField testID="post-city" label="City" value={city} onChangeText={setCity} placeholder="Berlin" />
            </View>
            <View style={{ flex: 1, marginLeft: spacing.sm }}>
              <TextField testID="post-area" label="Area / Neighborhood" value={area} onChangeText={setArea} placeholder="Kreuzberg" />
            </View>
          </View>

          <Pressable style={styles.pickerRow} onPress={() => setPickerOpen(true)} testID="post-open-picker">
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

          <Pressable style={styles.gpsRow} onPress={requestLocation} testID="post-use-gps">
            <Ionicons name="navigate" size={16} color={colors.brandPrimary} />
            <Text style={styles.gpsText}>
              {coords ? 'Refresh from GPS' : 'Use my current location'}
            </Text>
          </Pressable>

          <TextField
            testID="post-datetime"
            label="Date & Time"
            value={dateTime}
            onChangeText={setDateTime}
            placeholder="e.g. Sat 3pm or 2026-05-20 15:00"
          />

          <View style={styles.rowSplit}>
            <View style={{ flex: 1, marginRight: spacing.sm }}>
              <TextField testID="post-hours" label="Hours" value={hours} onChangeText={setHours} keyboardType="decimal-pad" />
            </View>
            <View style={{ flex: 1, marginLeft: spacing.sm }}>
              <TextField testID="post-budget" label="Budget (USD)" value={budget} onChangeText={setBudget} keyboardType="decimal-pad" />
            </View>
          </View>

          <TextField
            testID="post-notes"
            label="Additional notes (optional)"
            value={notes}
            onChangeText={setNotes}
            placeholder="Anything else the worker should know?"
            multiline
            numberOfLines={3}
            style={{ minHeight: 80, textAlignVertical: 'top' }}
          />

          <Text style={styles.section}>Payment method</Text>
          <View style={styles.payRow}>
            <Pressable
              testID="post-pay-online"
              style={[styles.payOption, paymentMethod === 'online' && styles.payOptionSel]}
              onPress={() => setPaymentMethod('online')}
            >
              <Ionicons name="card" size={20} color={paymentMethod === 'online' ? colors.onBrandPrimary : colors.onSurfaceSecondary} />
              <Text style={[styles.payLabel, paymentMethod === 'online' && { color: colors.onBrandPrimary }]}>Online (secure)</Text>
              <Text style={[styles.paySub, paymentMethod === 'online' && { color: colors.onBrandPrimary }]}>Pay via card in-app</Text>
            </Pressable>
            <Pressable
              testID="post-pay-cash"
              style={[styles.payOption, paymentMethod === 'cash' && styles.payOptionSel]}
              onPress={() => setPaymentMethod('cash')}
            >
              <Ionicons name="cash" size={20} color={paymentMethod === 'cash' ? colors.onBrandPrimary : colors.onSurfaceSecondary} />
              <Text style={[styles.payLabel, paymentMethod === 'cash' && { color: colors.onBrandPrimary }]}>Cash</Text>
              <Text style={[styles.paySub, paymentMethod === 'cash' && { color: colors.onBrandPrimary }]}>Pay in person</Text>
            </Pressable>
          </View>

          {error ? <Text style={styles.error} testID="post-error">{error}</Text> : null}
          <View style={{ height: spacing.md }} />
          <Button testID="post-submit" title="Post job" onPress={submit} loading={posting} />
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
  header: { paddingHorizontal: spacing.lg, paddingBottom: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.divider },
  h1: { fontSize: typography.size.xxl, fontWeight: '700', color: colors.onSurface, marginTop: spacing.sm },
  sub: { fontSize: typography.size.base, color: colors.onSurfaceTertiary, marginTop: 4 },
  section: { fontSize: typography.size.sm, fontWeight: '600', color: colors.onSurfaceSecondary, marginBottom: spacing.sm, marginTop: spacing.sm },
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
  payRow: { flexDirection: 'row', gap: spacing.md, marginBottom: spacing.md },
  payOption: {
    flex: 1, padding: spacing.md, borderRadius: radius.md,
    borderWidth: 1.5, borderColor: colors.border,
    backgroundColor: colors.surfaceSecondary, alignItems: 'flex-start', gap: 4,
  },
  payOptionSel: { borderColor: colors.brandPrimary, backgroundColor: colors.brandPrimary },
  payLabel: { fontSize: typography.size.base, fontWeight: '700', color: colors.onSurface, marginTop: 4 },
  paySub: { fontSize: 11, color: colors.onSurfaceTertiary },
});
