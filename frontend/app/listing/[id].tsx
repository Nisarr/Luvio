import React, { useCallback, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, ActivityIndicator, Modal, Alert, TextInput, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter, useFocusEffect } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { apiFetch } from '@/src/api/client';
import { useAuth } from '@/src/context/AuthContext';
import { Button } from '@/src/components/Button';
import { LuvioMap } from '@/src/components/LuvioMap';
import { openDirections } from '@/src/utils/maps';
import { useCurrency } from '@/src/hooks/useCurrency';
import { formatMoney } from '@/src/utils/currency';
import { colors, radius, spacing, typography } from '@/src/theme/tokens';
import { useI18n } from '@/src/i18n';

type Listing = any & { seller?: { user_id: string; name: string; avatar_url?: string; rating_avg?: number; rating_count?: number; city?: string } };

const REPORT_REASONS = [
  'Prohibited item',
  'Suspected scam',
  'Inappropriate content',
  'Spam',
  'Other',
];

export default function ListingDetail() {
  const { format } = useCurrency();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { token, user } = useAuth();
  const { t } = useI18n();
  const router = useRouter();
  const [listing, setListing] = useState<Listing | null>(null);
  const [loading, setLoading] = useState(true);
  const [reportModal, setReportModal] = useState(false);
  const [reportReason, setReportReason] = useState<string>(REPORT_REASONS[0]);
  const [reportDetails, setReportDetails] = useState('');
  const [photoIdx, setPhotoIdx] = useState(0);

  const load = useCallback(async () => {
    if (!token || !id) return;
    try {
      const l = await apiFetch<Listing>(`/listings/${id}`, { token });
      setListing(l);
    } catch (e: any) { Alert.alert('Error', e.message); }
  }, [token, id]);

  useFocusEffect(useCallback(() => {
    setLoading(true); load().finally(() => setLoading(false));
  }, [load]));

  if (loading || !listing) return <View style={styles.center}><ActivityIndicator color={colors.brandPrimary} /></View>;

  const isFree = listing.listing_type === 'giveaway' || listing.price === 0;
  const isSeller = user?.user_id === listing.seller_id;

  const openChat = async () => {
    try {
      const th = await apiFetch<{ thread_id: string }>(`/listings/${id}/thread`, { method: 'POST', token: token || undefined });
      router.push(`/chat/${th.thread_id}`);
    } catch (e: any) { Alert.alert('Error', e.message); }
  };

  const submitReport = async () => {
    try {
      await apiFetch('/reports', {
        method: 'POST', token: token || undefined,
        body: { target_type: 'listing', target_id: id, reason: reportReason, details: reportDetails },
      });
      setReportModal(false);
      setReportDetails('');
      Alert.alert('Reported', 'Thanks — our team will review this listing.');
    } catch (e: any) { Alert.alert('Error', e.message); }
  };

  const markSold = async () => {
    try {
      await apiFetch(`/listings/${id}`, { method: 'PATCH', token: token || undefined, body: { status: 'sold' } });
      await load();
    } catch (e: any) { Alert.alert('Error', e.message); }
  };

  const removeListing = async () => {
    try {
      await apiFetch(`/listings/${id}`, { method: 'DELETE', token: token || undefined });
      router.back();
    } catch (e: any) { Alert.alert('Error', e.message); }
  };

  const featureListing = () => {
    Alert.alert(
      'Boost this listing',
      'Get more views. Choose duration:',
      [
        { text: '24 hours · $2.99', onPress: () => doFeature(24) },
        { text: '7 days · $9.99', onPress: () => doFeature(168) },
        { text: '30 days · $24.99', onPress: () => doFeature(720) },
        { text: 'Cancel', style: 'cancel' },
      ],
    );
  };

  const doFeature = async (hours: number) => {
    try {
      // SEC-002: step 1 — request checkout URL
      const res = await apiFetch<any>(`/listings/${id}/feature`, {
        method: 'POST',
        token: token || undefined,
        body: { hours },
      });
      if (res?.requires_payment && res.checkout_url && res.session_id) {
        if (Platform.OS === 'web') {
          if (typeof window !== 'undefined') window.open(res.checkout_url, '_blank');
        } else {
          await WebBrowser.openBrowserAsync(res.checkout_url);
        }
        // SEC-002: step 2 — after returning, confirm activation with session_id
        setTimeout(async () => {
          try {
            const confirmed = await apiFetch<any>(`/listings/${id}/feature`, {
              method: 'POST',
              token: token || undefined,
              body: { hours, session_id: res.session_id },
            });
            if (confirmed?.ok) {
              Alert.alert('Boosted!', 'Your listing is now featured.');
              await load();
            }
          } catch (err: any) {
            Alert.alert('Payment not completed', err?.message || 'Please try again.');
          }
        }, 3000);
        return;
      }
      if (res?.ok) {
        Alert.alert('Boosted!', 'Your listing is now featured.');
        await load();
      }
    } catch (e: any) { Alert.alert('Boost failed', e.message); }
  };

  const photos: string[] = listing.photos || [];

  return (
    <View style={styles.root} testID="listing-detail-screen">
      <SafeAreaView edges={['top']} style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={12} testID="listing-back">
          <Ionicons name="chevron-back" size={26} color={colors.onSurface} />
        </Pressable>
        <Text style={styles.headerTitle} numberOfLines={1}>{t('listing.item')}</Text>
        <Pressable onPress={() => setReportModal(true)} hitSlop={12} testID="listing-report-btn">
          <Ionicons name="flag-outline" size={22} color={colors.onSurface} />
        </Pressable>
      </SafeAreaView>

      <ScrollView contentContainerStyle={{ paddingBottom: 140 }}>
        {photos.length > 0 ? (
          <View>
            <ScrollView
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              onMomentumScrollEnd={(e) => setPhotoIdx(Math.round(e.nativeEvent.contentOffset.x / e.nativeEvent.layoutMeasurement.width))}
            >
              {photos.map((p, i) => (
                <Image key={i} source={p} style={styles.mainPhoto} contentFit="cover" />
              ))}
            </ScrollView>
            {photos.length > 1 && (
              <View style={styles.dots}>
                {photos.map((_, i) => (
                  <View key={i} style={[styles.dot, i === photoIdx && styles.dotActive]} />
                ))}
              </View>
            )}
          </View>
        ) : (
          <View style={styles.noPhoto}>
            <Ionicons name="image-outline" size={44} color={colors.muted} />
            <Text style={{ color: colors.muted, marginTop: spacing.sm }}>No photo</Text>
          </View>
        )}

        <View style={styles.content}>
          <View style={styles.priceRow}>
            <Text style={styles.price}>{isFree ? 'FREE' : (listing.currency && listing.currency !== 'USD' ? formatMoney(listing.price, listing.currency) : format(listing.price))}</Text>
            <View style={styles.categoryPill}>
              <Text style={styles.categoryText}>{listing.category}</Text>
            </View>
          </View>
          <Text style={styles.title}>{listing.title}</Text>

          <View style={styles.metaRow}>
            <Ionicons name="location" size={14} color={colors.brandPrimary} />
            <Text style={styles.meta}>{listing.area}{listing.area && listing.city ? ', ' : ''}{listing.city}</Text>
          </View>

          {listing.lat != null && listing.lng != null ? (
            <View style={styles.mapCard}>
              <LuvioMap
                center={{ lat: listing.lat, lng: listing.lng }}
                pins={[{ id: listing.listing_id, lat: listing.lat, lng: listing.lng, title: listing.title, type: isFree ? 'giveaway' : 'sell' }]}
                zoom={14}
                interactive={false}
                showUserLocation={false}
                style={styles.mapMini}
              />
              <Pressable
                style={styles.directionsBtn}
                onPress={() => openDirections(listing.lat, listing.lng, listing.title)}
                testID="listing-directions"
              >
                <Ionicons name="navigate" size={16} color={colors.onBrandPrimary} />
                <Text style={styles.directionsText}>Get directions</Text>
              </Pressable>
            </View>
          ) : null}

          {listing.status !== 'active' && (
            <View style={styles.statusBanner}>
              <Ionicons name="checkmark-circle" size={16} color={colors.success} />
              <Text style={styles.statusText}>{listing.status?.toUpperCase()}</Text>
            </View>
          )}

          <Text style={styles.section}>{t('post.description')}</Text>
          <Text style={styles.description}>{listing.description}</Text>

          {listing.seller && !isSeller && (
            <Pressable
              testID="listing-seller-link"
              style={styles.sellerCard}
              onPress={() => router.push(`/user/${listing.seller?.user_id}`)}
            >
              <View style={styles.sellerAvatar}>
                {listing.seller.avatar_url ? (
                  <Image source={listing.seller.avatar_url} style={{ width: 48, height: 48, borderRadius: 24 }} />
                ) : (
                  <Text style={{ color: colors.onBrandTertiary, fontWeight: '700', fontSize: 18 }}>
                    {listing.seller.name?.slice(0, 1).toUpperCase()}
                  </Text>
                )}
              </View>
              <View style={{ flex: 1, marginLeft: spacing.md }}>
                <Text style={styles.sellerName}>{listing.seller.name}</Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 2 }}>
                  <Ionicons name="star" size={12} color={colors.warning} />
                  <Text style={styles.sellerRating}>
                    {(listing.seller.rating_avg || 0).toFixed(1)} ({listing.seller.rating_count || 0}) · Seller
                  </Text>
                </View>
              </View>
              <Ionicons name="chevron-forward" size={20} color={colors.muted} />
            </Pressable>
          )}
        </View>
      </ScrollView>

      <SafeAreaView edges={['bottom']} style={styles.footer}>
        {isSeller && listing.status === 'active' ? (
          <Pressable
            style={styles.featureBanner}
            onPress={featureListing}
            disabled={!!listing.is_featured}
            testID="listing-feature-btn"
          >
            <Ionicons name="star" size={16} color="#fff" />
            <Text style={styles.featureBannerText}>
              {listing.is_featured ? '⭐ Featured' : 'Boost this listing — from $2.99'}
            </Text>
          </Pressable>
        ) : null}
        {isSeller ? (
          <View style={{ flexDirection: 'row', gap: spacing.sm }}>
            {listing.status === 'active' && (
              <View style={{ flex: 1 }}>
                <Button testID="listing-mark-sold" title={t('listing.markSold')} onPress={markSold} variant="secondary" />
              </View>
            )}
            <View style={{ flex: 1 }}>
              <Button testID="listing-delete" title={t('common.delete')} onPress={removeListing} variant="outline" />
            </View>
          </View>
        ) : listing.status === 'active' ? (
          <Button testID="listing-contact-seller" title={t('listing.contactSeller')} onPress={openChat} />
        ) : (
          <Text style={styles.footerHint}>{t('listing.unavailable')}</Text>
        )}
      </SafeAreaView>

      {/* Report Modal */}
      <Modal transparent visible={reportModal} animationType="slide" onRequestClose={() => setReportModal(false)}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.modalBg}>
          <Pressable style={{ flex: 1 }} onPress={() => setReportModal(false)} />
          <View style={styles.sheet}>
            <View style={styles.sheetHandle} />
            <Text style={styles.sheetTitle}>Report listing</Text>
            <Text style={styles.sheetSub}>Help keep the community safe.</Text>
            <View style={{ marginTop: spacing.md, gap: spacing.sm }}>
              {REPORT_REASONS.map(r => (
                <Pressable
                  key={r}
                  testID={`report-${r}`}
                  style={[styles.reasonRow, reportReason === r && styles.reasonSel]}
                  onPress={() => setReportReason(r)}
                >
                  <Ionicons
                    name={reportReason === r ? 'radio-button-on' : 'radio-button-off'}
                    size={20}
                    color={reportReason === r ? colors.brandPrimary : colors.muted}
                  />
                  <Text style={styles.reasonText}>{r}</Text>
                </Pressable>
              ))}
            </View>
            <TextInput
              testID="report-details"
              style={styles.detailsInput}
              value={reportDetails}
              onChangeText={setReportDetails}
              placeholder="Additional details (optional)"
              placeholderTextColor={colors.muted}
              multiline
            />
            <View style={{ height: spacing.md }} />
            <Button testID="report-submit" title="Submit report" onPress={submitReport} />
            <View style={{ height: spacing.lg }} />
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.surface },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: spacing.lg, paddingVertical: spacing.md,
    borderBottomWidth: 1, borderBottomColor: colors.divider,
  },
  headerTitle: { fontSize: typography.size.lg, fontWeight: '700', flex: 1, textAlign: 'center' },
  mainPhoto: { width: 390, height: 320, backgroundColor: colors.surfaceTertiary },
  noPhoto: { height: 200, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surfaceTertiary },
  dots: {
    position: 'absolute', bottom: spacing.md, left: 0, right: 0,
    flexDirection: 'row', justifyContent: 'center', gap: 6,
  },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.5)' },
  dotActive: { backgroundColor: '#fff', width: 20 },
  content: { padding: spacing.lg },
  priceRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  price: { fontSize: typography.size.xxxl, fontWeight: '700', color: colors.brandPrimary },
  categoryPill: {
    backgroundColor: colors.brandTertiary, borderRadius: radius.pill,
    paddingHorizontal: spacing.md, paddingVertical: 4,
  },
  categoryText: { color: colors.onBrandTertiary, fontWeight: '600', fontSize: typography.size.sm, textTransform: 'capitalize' },
  title: { fontSize: typography.size.xl, fontWeight: '700', color: colors.onSurface, marginTop: spacing.xs },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: spacing.sm },
  meta: { color: colors.onSurfaceSecondary, fontSize: typography.size.base, fontWeight: '600' },
  mapCard: {
    borderRadius: radius.md, overflow: 'hidden',
    marginTop: spacing.md, position: 'relative',
    borderWidth: 1, borderColor: colors.border,
  },
  mapMini: { height: 160, minHeight: 160 },
  directionsBtn: {
    position: 'absolute', right: 10, bottom: 10,
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: colors.brandPrimary,
    paddingHorizontal: 12, paddingVertical: 8,
    borderRadius: radius.pill,
    shadowColor: '#000', shadowOpacity: 0.15, shadowRadius: 4, shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  directionsText: { color: colors.onBrandPrimary, fontWeight: '700', fontSize: typography.size.sm },
  statusBanner: {
    flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: spacing.md,
    backgroundColor: '#E3F1E5', paddingHorizontal: spacing.md, paddingVertical: 6,
    borderRadius: radius.pill, alignSelf: 'flex-start',
  },
  statusText: { color: colors.success, fontWeight: '700', fontSize: typography.size.sm },
  section: { fontSize: typography.size.sm, fontWeight: '600', color: colors.muted, marginTop: spacing.lg, marginBottom: 6 },
  description: { color: colors.onSurfaceSecondary, fontSize: typography.size.base, lineHeight: 22 },
  sellerCard: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: colors.surfaceSecondary, borderRadius: radius.lg, padding: spacing.md,
    borderWidth: 1, borderColor: colors.border, marginTop: spacing.lg,
  },
  sellerAvatar: {
    width: 48, height: 48, borderRadius: 24, backgroundColor: colors.brandTertiary,
    alignItems: 'center', justifyContent: 'center', overflow: 'hidden',
  },
  sellerName: { fontSize: typography.size.base, fontWeight: '700', color: colors.onSurface },
  sellerRating: { color: colors.onSurfaceSecondary, marginLeft: 4, fontSize: typography.size.sm },
  footer: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    backgroundColor: colors.surfaceSecondary,
    borderTopWidth: 1, borderTopColor: colors.divider,
    paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.sm,
  },
  footerHint: { textAlign: 'center', color: colors.muted, paddingVertical: spacing.md },
  featureBanner: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    paddingHorizontal: spacing.md, paddingVertical: 10,
    borderRadius: radius.pill,
    backgroundColor: '#C69C1F',
    marginBottom: spacing.sm, alignSelf: 'stretch', justifyContent: 'center',
  },
  featureBannerText: { color: '#fff', fontWeight: '800', fontSize: typography.size.sm },
  modalBg: { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)', justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg,
    padding: spacing.lg, paddingBottom: spacing.xl,
  },
  sheetHandle: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: colors.borderStrong, marginBottom: spacing.md },
  sheetTitle: { fontSize: typography.size.xl, fontWeight: '700', color: colors.onSurface },
  sheetSub: { color: colors.muted, marginTop: 4, fontSize: typography.size.sm },
  reasonRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.sm, paddingHorizontal: spacing.md, borderRadius: radius.md },
  reasonSel: { backgroundColor: colors.brandTertiary },
  reasonText: { color: colors.onSurface, fontSize: typography.size.base },
  detailsInput: {
    marginTop: spacing.md,
    backgroundColor: colors.surfaceTertiary, borderRadius: radius.md,
    padding: spacing.md, minHeight: 80, textAlignVertical: 'top',
    color: colors.onSurface, fontSize: typography.size.base,
  },
});
