import React, { useCallback, useMemo, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, TextInput, ActivityIndicator, Modal, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import * as WebBrowser from 'expo-web-browser';
import { useLocalSearchParams, useRouter, useFocusEffect } from 'expo-router';
import { apiFetch } from '@/src/api/client';
import { useAuth } from '@/src/context/AuthContext';
import { Button } from '@/src/components/Button';
import { LuvioMap } from '@/src/components/LuvioMap';
import { openDirections } from '@/src/utils/maps';
import { useCurrency } from '@/src/hooks/useCurrency';
import { formatMoney } from '@/src/utils/currency';
import { colors, radius, spacing, typography, categoryIcons } from '@/src/theme/tokens';
import { useI18n } from '@/src/i18n';

type Bid = {
  bid_id: string; worker_id: string; worker_name: string; worker_avatar?: string;
  worker_rating?: number; worker_rating_count?: number;
  amount: number; message: string; available_from?: string; status: string; created_at: string;
};
type Job = any & { bids: Bid[]; poster_id: string; hired_worker_id?: string | null };

export default function JobDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { token, user } = useAuth();
  const { t } = useI18n();
  const router = useRouter();
  const [job, setJob] = useState<Job | null>(null);
  const [loading, setLoading] = useState(true);
  const [bidModal, setBidModal] = useState(false);
  const [bidAmount, setBidAmount] = useState('');
  const [bidMessage, setBidMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [reviewModal, setReviewModal] = useState(false);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');

  const load = useCallback(async () => {
    if (!token || !id) return;
    try {
      const j = await apiFetch<Job>(`/jobs/${id}`, { token });
      setJob(j);
      if (bidAmount === '') setBidAmount(String(j.budget || ''));
    } catch (e: any) {
      Alert.alert('Error', e.message);
    }
  }, [token, id]);

  useFocusEffect(useCallback(() => {
    setLoading(true); load().finally(() => setLoading(false));
  }, [load]));

  const isPoster = job && user && job.poster_id === user.user_id;
  const myBid = useMemo(() => job?.bids?.find((b: Bid) => b.worker_id === user?.user_id), [job, user]);

  const { format: fmt, currency: userCurrency } = useCurrency();
  const money = (amount: number | null | undefined) => {
    if (job?.currency && job.currency !== userCurrency.code) return formatMoney(amount, job.currency);
    return fmt(amount);
  };
  const currencySymbol = job?.currency
    ? formatMoney(0, job.currency).replace(/\d|,|\.|\s|-/g, '') || '$'
    : userCurrency.symbol;

  const submitBid = async () => {
    const amt = parseFloat(bidAmount);
    if (isNaN(amt) || amt <= 0) { Alert.alert('Invalid', 'Enter a valid amount'); return; }
    setSubmitting(true);
    try {
      await apiFetch(`/jobs/${id}/bids`, {
        method: 'POST', token: token || undefined,
        body: { amount: amt, message: bidMessage, available_from: null },
      });
      setBidModal(false); setBidMessage('');
      await load();
    } catch (e: any) {
      Alert.alert('Error', e.message);
    } finally { setSubmitting(false); }
  };

  const hire = async (workerId: string) => {
    try {
      await apiFetch(`/jobs/${id}/hire/${workerId}`, { method: 'POST', token: token || undefined });
      await load();
    } catch (e: any) { Alert.alert('Error', e.message); }
  };

  const complete = async () => {
    try {
      await apiFetch(`/jobs/${id}/complete`, { method: 'POST', token: token || undefined });
      await load();
      setReviewModal(true);
    } catch (e: any) { Alert.alert('Error', e.message); }
  };

  const submitReview = async () => {
    try {
      await apiFetch(`/jobs/${id}/review`, {
        method: 'POST', token: token || undefined,
        body: { rating: reviewRating, comment: reviewComment },
      });
      setReviewModal(false);
      setReviewComment('');
      Alert.alert('Thanks!', 'Your review has been submitted.');
    } catch (e: any) { Alert.alert('Error', e.message); }
  };

  const startPayment = async () => {
    if (!id) return;
    try {
      const res = await apiFetch<{ checkout_url?: string; already?: boolean }>(
        `/jobs/${id}/pay/checkout`,
        { method: 'POST', token: token || undefined },
      );
      if (res.already) { await load(); return; }
      if (res.checkout_url) {
        if (Platform.OS === 'web') {
          if (typeof window !== 'undefined') window.open(res.checkout_url, '_blank');
        } else {
          await WebBrowser.openBrowserAsync(res.checkout_url);
        }
        // Poll status after returning
        setTimeout(async () => {
          try {
            await apiFetch(`/jobs/${id}/pay/status`, { token: token || undefined });
            await load();
          } catch {}
        }, 2000);
      }
    } catch (e: any) { Alert.alert('Payment error', e.message); }
  };

  const confirmCash = async () => {
    if (!id) return;
    try {
      await apiFetch(`/jobs/${id}/pay/mark-cash`, { method: 'POST', token: token || undefined });
      await load();
    } catch (e: any) { Alert.alert('Error', e.message); }
  };

  const releaseFunds = async () => {
    if (!id) return;
    Alert.alert(
      'Release funds?',
      'Confirm the job is complete and release the payment to the worker. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Release',
          style: 'default',
          onPress: async () => {
            try {
              await apiFetch(`/jobs/${id}/pay/release`, { method: 'POST', token: token || undefined });
              Alert.alert('Released', 'Funds have been released to the worker.');
              await load();
            } catch (e: any) { Alert.alert('Error', e.message); }
          },
        },
      ],
    );
  };

  const featureJob = async () => {
    if (!id) return;
    Alert.alert(
      'Feature this job',
      'Boost visibility so more people see it. Choose duration:',
      [
        { text: '24 hours · $4.99', onPress: () => doFeature(24) },
        { text: '7 days · $14.99', onPress: () => doFeature(168) },
        { text: '30 days · $39.99', onPress: () => doFeature(720) },
        { text: 'Cancel', style: 'cancel' },
      ],
    );
  };

  const doFeature = async (hours: number) => {
    try {
      // SEC-002: step 1 — request checkout URL from backend
      const res = await apiFetch<any>(`/jobs/${id}/feature`, {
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
            const confirmed = await apiFetch<any>(`/jobs/${id}/feature`, {
              method: 'POST',
              token: token || undefined,
              body: { hours, session_id: res.session_id },
            });
            if (confirmed?.ok) {
              Alert.alert('Featured!', 'Your job is now boosted.');
              await load();
            }
          } catch (err: any) {
            Alert.alert('Payment not completed', err?.message || 'Please try again.');
          }
        }, 3000);
        return;
      }
      if (res?.ok) {
        Alert.alert('Featured!', 'Your job is now boosted.');
        await load();
      }
    } catch (e: any) { Alert.alert('Feature failed', e.message); }
  };

  const openChat = async (otherUserId: string) => {
    if (!id || !otherUserId) return;
    try {
      const thread = await apiFetch<{ thread_id: string }>(
        `/threads/open?job_id=${id}&other_user_id=${otherUserId}`,
        { method: 'POST', token: token || undefined },
      );
      router.push(`/chat/${thread.thread_id}`);
    } catch (e: any) { Alert.alert('Error', e.message); }
  };

  if (loading || !job) {
    return <View style={styles.center}><ActivityIndicator color={colors.brandPrimary} /></View>;
  }

  const catIcon = categoryIcons[job.category] || 'grid-outline';

  return (
    <View style={styles.root} testID="job-detail-screen">
      <SafeAreaView edges={['top']} style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={12} testID="job-back"><Ionicons name="chevron-back" size={26} color={colors.onSurface} /></Pressable>
        <Text style={styles.headerTitle} numberOfLines={1}>{t('job.details')}</Text>
        <View style={{ width: 26 }} />
      </SafeAreaView>

      <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: 140 }}>
        <View style={styles.card}>
          <View style={styles.titleRow}>
            <View style={styles.iconWrap}><Ionicons name={catIcon as any} size={24} color={colors.onBrandTertiary} /></View>
            <View style={{ flex: 1 }}>
              <Text style={styles.title}>{job.title}</Text>
              <Pressable
                onPress={() => job.poster_id !== user?.user_id && router.push(`/user/${job.poster_id}`)}
                testID="job-poster-link"
              >
                <Text style={styles.subMeta}>
                  Posted by <Text style={{ fontWeight: '700', color: colors.brandPrimary }}>{job.poster_name || 'User'}</Text> · {job.status?.toUpperCase()}
                </Text>
              </Pressable>
            </View>
          </View>

          <View style={styles.pillsRow}>
            <View style={styles.pill}><Ionicons name="cash-outline" size={14} color={colors.onSurfaceSecondary} /><Text style={styles.pillText}>{money(job.budget)} budget</Text></View>
            <View style={styles.pill}><Ionicons name="time-outline" size={14} color={colors.onSurfaceSecondary} /><Text style={styles.pillText}>{job.hours}h</Text></View>
            <View style={styles.pill}><Ionicons name="calendar-outline" size={14} color={colors.onSurfaceSecondary} /><Text style={styles.pillText} numberOfLines={1}>{job.date_time}</Text></View>
            <View style={styles.pill}>
              <Ionicons name={job.payment_method === 'cash' ? 'cash' : 'card'} size={14} color={colors.onSurfaceSecondary} />
              <Text style={styles.pillText}>{job.payment_method === 'cash' ? 'Cash' : 'Online'}</Text>
            </View>
          </View>

          <View style={styles.metaLine}>
            <Ionicons name="location" size={16} color={colors.brandPrimary} />
            <Text style={styles.metaText}>{job.area}{job.area && job.city ? ', ' : ''}{job.city}</Text>
          </View>

          {job.lat != null && job.lng != null ? (
            <View style={styles.mapCard}>
              <LuvioMap
                center={{ lat: job.lat, lng: job.lng }}
                pins={[{ id: job.job_id, lat: job.lat, lng: job.lng, title: job.title, type: 'job' }]}
                zoom={14}
                interactive={false}
                showUserLocation={false}
                style={styles.mapMini}
              />
              <Pressable
                style={styles.directionsBtn}
                onPress={() => openDirections(job.lat, job.lng, job.title)}
                testID="job-directions"
              >
                <Ionicons name="navigate" size={16} color={colors.onBrandPrimary} />
                <Text style={styles.directionsText}>Get directions</Text>
              </Pressable>
            </View>
          ) : null}

          {job.payment_status === 'paid' || job.payment_status === 'cash_paid' || job.payment_status === 'held' || job.payment_status === 'released' ? (
            <View style={styles.paidBadge}>
              <Ionicons name="checkmark-circle" size={14} color={colors.success} />
              <Text style={styles.paidBadgeText}>
                {job.payment_status === 'held'
                  ? '🛡️ Payment held in escrow'
                  : job.payment_status === 'released'
                    ? '✅ Funds released to worker'
                    : job.payment_status === 'cash_paid'
                      ? 'Cash payment confirmed'
                      : 'Payment received (online)'}
              </Text>
            </View>
          ) : null}

          {isPoster && job.status === 'open' && (
            <Pressable
              style={styles.featureBanner}
              onPress={() => featureJob()}
              testID="job-feature-btn"
              disabled={!!job.is_featured}
            >
              <Ionicons name="star" size={18} color="#fff" />
              <View style={{ flex: 1 }}>
                <Text style={styles.featureBannerTitle}>
                  {job.is_featured ? '⭐ Featured until ' + new Date(job.featured_until).toLocaleDateString() : 'Feature this job'}
                </Text>
                <Text style={styles.featureBannerSub}>
                  {job.is_featured ? 'Appearing at the top of results' : 'Boost visibility — from $4.99'}
                </Text>
              </View>
              {!job.is_featured && <Ionicons name="chevron-forward" size={18} color="#fff" />}
            </Pressable>
          )}

          {isPoster && job.payment_status === 'held' && (
            <Pressable style={styles.releaseBtn} onPress={releaseFunds} testID="job-release-funds">
              <Ionicons name="lock-open" size={16} color="#fff" />
              <Text style={styles.releaseBtnText}>Release funds to worker</Text>
            </Pressable>
          )}

          <Text style={styles.sectionLabel}>{t('post.description')}</Text>
          <Text style={styles.description}>{job.description}</Text>

          {job.photos && job.photos.length > 0 && (
            <>
              <Text style={styles.sectionLabel}>{t('post.photos')}</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm }}>
                {job.photos.map((p: string, i: number) => (
                  <Image key={i} source={p} style={styles.jobPhoto} contentFit="cover" />
                ))}
              </ScrollView>
            </>
          )}

          {job.notes ? (
            <>
              <Text style={styles.sectionLabel}>Additional notes</Text>
              <Text style={styles.description}>{job.notes}</Text>
            </>
          ) : null}
        </View>

        <Text style={styles.sectionTitle}>
          {t('job.offers', { n: job.bids?.length || 0 })}
        </Text>

        {(!job.bids || job.bids.length === 0) ? (
          <View style={styles.emptyBids}>
            <Ionicons name="pricetags-outline" size={30} color={colors.muted} />
            <Text style={styles.emptyTitle}>{t('job.noOffers')}</Text>
          </View>
        ) : (
          job.bids.map((b: Bid) => {
            const isMe = b.worker_id === user?.user_id;
            const isAccepted = b.status === 'accepted';
            return (
              <View key={b.bid_id} style={[styles.bidCard, isAccepted && { borderColor: colors.brandPrimary, borderWidth: 2 }]}>
                <Pressable onPress={() => router.push(`/user/${b.worker_id}`)} style={styles.bidHeader}>
                  <View style={[styles.bidAvatar, { backgroundColor: colors.brandTertiary }]}>
                    <Text style={{ color: colors.onBrandTertiary, fontWeight: '700' }}>{b.worker_name?.slice(0, 1).toUpperCase()}</Text>
                  </View>
                  <View style={{ flex: 1, marginLeft: spacing.md }}>
                    <Text style={styles.bidName}>{b.worker_name}{isMe ? ' (You)' : ''}</Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 2 }}>
                      <Ionicons name="star" size={12} color={colors.warning} />
                      <Text style={styles.bidRating}>
                        {(b.worker_rating ?? 0).toFixed(1)} ({b.worker_rating_count ?? 0})
                      </Text>
                      {isAccepted && (
                        <View style={styles.acceptedPill}>
                          <Ionicons name="checkmark-circle" size={11} color={colors.onBrandPrimary} />
                          <Text style={styles.acceptedText}>{t('job.hired')}</Text>
                        </View>
                      )}
                    </View>
                  </View>
                  <Text style={styles.bidAmount}>{money(b.amount)}</Text>
                </Pressable>
                {b.message ? <Text style={styles.bidMessage}>{b.message}</Text> : null}
                <View style={styles.bidActions}>
                  {!isMe && (
                    <Pressable
                      testID={`bid-chat-${b.bid_id}`}
                      style={[styles.actionBtn, { backgroundColor: colors.surfaceTertiary }]}
                      onPress={() => openChat(b.worker_id)}
                    >
                      <Ionicons name="chatbubble-outline" size={14} color={colors.onSurface} />
                      <Text style={styles.actionText}>{t('job.chat')}</Text>
                    </Pressable>
                  )}
                  {isPoster && job.status === 'open' && (
                    <Pressable
                      testID={`bid-hire-${b.bid_id}`}
                      style={[styles.actionBtn, { backgroundColor: colors.brandPrimary }]}
                      onPress={() => hire(b.worker_id)}
                    >
                      <Ionicons name="checkmark-circle" size={14} color={colors.onBrandPrimary} />
                      <Text style={[styles.actionText, { color: colors.onBrandPrimary }]}>{t('job.hire')}</Text>
                    </Pressable>
                  )}
                </View>
              </View>
            );
          })
        )}
      </ScrollView>

      {/* Sticky footer */}
      <SafeAreaView edges={['bottom']} style={styles.footer}>
        {isPoster ? (
          job.status === 'assigned' ? (
            <View style={{ gap: spacing.sm }}>
              {job.payment_status !== 'paid' && job.payment_status !== 'cash_paid' && (
                job.payment_method === 'cash' ? (
                  <Button testID="job-pay-cash" title={`Confirm cash payment (${money(job.budget)})`} onPress={confirmCash} variant="secondary" />
                ) : (
                  <Button testID="job-pay-online" title={`Pay ${money(job.budget)} online`} onPress={startPayment} variant="secondary" />
                )
              )}
              <Button testID="job-complete-btn" title={t('job.markComplete')} onPress={complete} />
            </View>
          ) : job.status === 'completed' ? (
            <View style={{ gap: spacing.sm }}>
              {job.payment_status !== 'paid' && job.payment_status !== 'cash_paid' && (
                job.payment_method === 'cash' ? (
                  <Button testID="job-pay-cash" title={`Confirm cash payment (${money(job.budget)})`} onPress={confirmCash} variant="secondary" />
                ) : (
                  <Button testID="job-pay-online" title={`Pay ${money(job.budget)} online`} onPress={startPayment} variant="secondary" />
                )
              )}
              <Button testID="job-review-btn" title={t('job.leaveReview')} onPress={() => setReviewModal(true)} />
            </View>
          ) : (
            <Text style={styles.footerHint}>{t('job.waitingForOffers')}</Text>
          )
        ) : job.status !== 'open' ? (
          job.status === 'assigned' && job.hired_worker_id === user?.user_id ? (
            <Button testID="job-hired-chat" title={t('job.hiredChatCustomer')} onPress={() => openChat(job.poster_id)} />
          ) : job.status === 'completed' && job.hired_worker_id === user?.user_id ? (
            <Button testID="job-review-worker" title={t('job.reviewCustomer')} onPress={() => setReviewModal(true)} />
          ) : (
            <Text style={styles.footerHint}>{t('job.jobIs', { status: job.status })}</Text>
          )
        ) : (
          <Button
            testID="job-bid-btn"
            title={myBid ? `${t('job.updateOffer')} (${currencySymbol}${Math.round(myBid.amount)})` : t('job.sendOffer')}
            onPress={() => { if (myBid) { setBidAmount(String(myBid.amount)); setBidMessage(myBid.message || ''); } setBidModal(true); }}
          />
        )}
      </SafeAreaView>

      {/* Bid Modal */}
      <Modal transparent visible={bidModal} animationType="slide" onRequestClose={() => setBidModal(false)}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.modalBg}>
          <Pressable style={{ flex: 1 }} onPress={() => setBidModal(false)} />
          <View style={styles.sheet}>
            <View style={styles.sheetHandle} />
            <Text style={styles.sheetTitle}>Your offer</Text>
            <Text style={styles.sheetSub}>Budget hint: {money(job.budget)}</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: spacing.md }}>
              <Pressable onPress={() => setBidAmount(String(Math.max(1, (parseFloat(bidAmount) || 0) - 5)))} style={styles.stepper} testID="bid-decrement">
                <Ionicons name="remove" size={22} color={colors.onSurface} />
              </Pressable>
              <View style={styles.amountBox}>
                <Text style={styles.amountPrefix}>{currencySymbol}</Text>
                <TextInput
                  testID="bid-amount-input"
                  style={styles.amountInput}
                  value={bidAmount}
                  keyboardType="numeric"
                  onChangeText={setBidAmount}
                />
              </View>
              <Pressable onPress={() => setBidAmount(String((parseFloat(bidAmount) || 0) + 5))} style={styles.stepper} testID="bid-increment">
                <Ionicons name="add" size={22} color={colors.onSurface} />
              </Pressable>
            </View>
            <TextInput
              testID="bid-message-input"
              style={styles.msgInput}
              value={bidMessage}
              onChangeText={setBidMessage}
              placeholder="Tell them why you're the right fit"
              placeholderTextColor={colors.muted}
              multiline
            />
            <View style={{ height: spacing.md }} />
            <Button testID="bid-submit" title={myBid ? 'Update offer' : 'Send offer'} loading={submitting} onPress={submitBid} />
            <View style={{ height: spacing.lg }} />
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Review Modal */}
      <Modal transparent visible={reviewModal} animationType="slide" onRequestClose={() => setReviewModal(false)}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.modalBg}>
          <Pressable style={{ flex: 1 }} onPress={() => setReviewModal(false)} />
          <View style={styles.sheet}>
            <View style={styles.sheetHandle} />
            <Text style={styles.sheetTitle}>Leave a review</Text>
            <View style={{ flexDirection: 'row', justifyContent: 'center', marginVertical: spacing.md }}>
              {[1, 2, 3, 4, 5].map(n => (
                <Pressable key={n} onPress={() => setReviewRating(n)} testID={`review-star-${n}`}>
                  <Ionicons name={n <= reviewRating ? 'star' : 'star-outline'} size={36} color={colors.warning} />
                </Pressable>
              ))}
            </View>
            <TextInput
              testID="review-comment"
              style={styles.msgInput}
              value={reviewComment}
              onChangeText={setReviewComment}
              placeholder="Share your experience"
              placeholderTextColor={colors.muted}
              multiline
            />
            <View style={{ height: spacing.md }} />
            <Button testID="review-submit" title="Submit review" onPress={submitReview} />
            <View style={{ height: spacing.lg }} />
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.surface },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: spacing.lg, paddingVertical: spacing.md,
    borderBottomWidth: 1, borderBottomColor: colors.divider,
  },
  headerTitle: { fontSize: typography.size.lg, fontWeight: '700', color: colors.onSurface, flex: 1, textAlign: 'center' },
  card: {
    backgroundColor: colors.surfaceSecondary, borderRadius: radius.lg,
    padding: spacing.lg, borderWidth: 1, borderColor: colors.border,
  },
  titleRow: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: spacing.md },
  iconWrap: {
    width: 44, height: 44, borderRadius: radius.md,
    backgroundColor: colors.brandTertiary,
    alignItems: 'center', justifyContent: 'center', marginRight: spacing.md,
  },
  title: { fontSize: typography.size.xl, fontWeight: '700', color: colors.onSurface },
  subMeta: { fontSize: typography.size.sm, color: colors.onSurfaceTertiary, marginTop: 2 },
  pillsRow: { flexDirection: 'row', gap: spacing.sm, flexWrap: 'wrap', marginBottom: spacing.md },
  pill: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    paddingHorizontal: spacing.md, paddingVertical: 6,
    backgroundColor: colors.surfaceTertiary, borderRadius: radius.pill,
  },
  pillText: { fontSize: typography.size.sm, color: colors.onSurfaceSecondary, fontWeight: '600' },
  metaLine: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: spacing.md },
  metaText: { color: colors.onSurfaceSecondary, fontSize: typography.size.base, fontWeight: '600' },
  mapCard: {
    borderRadius: radius.md, overflow: 'hidden',
    marginBottom: spacing.md, position: 'relative',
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
  featureBanner: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    padding: spacing.md, borderRadius: radius.md,
    backgroundColor: '#C69C1F',
    marginTop: spacing.md, marginBottom: spacing.sm,
  },
  featureBannerTitle: { color: '#fff', fontWeight: '800', fontSize: typography.size.base },
  featureBannerSub: { color: 'rgba(255,255,255,0.85)', fontSize: 12, marginTop: 2 },
  releaseBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
    backgroundColor: colors.success,
    paddingVertical: 12, borderRadius: radius.pill,
    marginTop: spacing.sm,
  },
  releaseBtnText: { color: '#fff', fontWeight: '800', fontSize: typography.size.base },
  sectionLabel: { fontSize: typography.size.sm, fontWeight: '600', color: colors.muted, marginTop: spacing.sm, marginBottom: 6 },
  description: { color: colors.onSurfaceSecondary, fontSize: typography.size.base, lineHeight: 22 },
  jobPhoto: { width: 140, height: 100, borderRadius: radius.md, backgroundColor: colors.surfaceTertiary, marginBottom: spacing.sm },
  paidBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: '#E3F1E5', paddingHorizontal: spacing.md, paddingVertical: 6,
    borderRadius: radius.pill, alignSelf: 'flex-start', marginBottom: spacing.md,
  },
  paidBadgeText: { color: colors.success, fontSize: typography.size.sm, fontWeight: '700' },
  sectionTitle: { fontSize: typography.size.lg, fontWeight: '700', color: colors.onSurface, marginTop: spacing.xl, marginBottom: spacing.md },
  emptyBids: { alignItems: 'center', padding: spacing.xl },
  emptyTitle: { color: colors.muted, marginTop: spacing.sm },
  bidCard: {
    backgroundColor: colors.surfaceSecondary,
    borderRadius: radius.lg, padding: spacing.md,
    borderWidth: 1, borderColor: colors.border, marginBottom: spacing.md,
  },
  bidHeader: { flexDirection: 'row', alignItems: 'center' },
  bidAvatar: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  bidName: { fontSize: typography.size.base, fontWeight: '700', color: colors.onSurface },
  bidRating: { color: colors.onSurfaceSecondary, fontSize: 12, marginLeft: 4 },
  bidAmount: { fontSize: typography.size.xl, fontWeight: '700', color: colors.brandPrimary },
  bidMessage: { color: colors.onSurfaceSecondary, marginTop: spacing.sm, fontSize: typography.size.sm, lineHeight: 20 },
  bidActions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
  actionBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    paddingHorizontal: spacing.md, paddingVertical: 8, borderRadius: radius.pill,
  },
  actionText: { fontWeight: '700', fontSize: typography.size.sm, color: colors.onSurface },
  acceptedPill: {
    flexDirection: 'row', alignItems: 'center', gap: 3,
    marginLeft: spacing.sm, paddingHorizontal: 8, paddingVertical: 2,
    borderRadius: radius.pill, backgroundColor: colors.brandPrimary,
  },
  acceptedText: { color: colors.onBrandPrimary, fontSize: 10, fontWeight: '700' },
  footer: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    backgroundColor: colors.surfaceSecondary,
    borderTopWidth: 1, borderTopColor: colors.divider,
    paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.sm,
  },
  footerHint: { textAlign: 'center', color: colors.muted, paddingVertical: spacing.md },
  modalBg: { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)', justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg,
    padding: spacing.lg, paddingBottom: spacing.xl,
  },
  sheetHandle: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: colors.borderStrong, marginBottom: spacing.md },
  sheetTitle: { fontSize: typography.size.xl, fontWeight: '700', color: colors.onSurface },
  sheetSub: { color: colors.muted, marginTop: 4, fontSize: typography.size.sm },
  stepper: {
    width: 48, height: 48, borderRadius: 24,
    backgroundColor: colors.surfaceTertiary,
    alignItems: 'center', justifyContent: 'center',
  },
  amountBox: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    marginHorizontal: spacing.md,
  },
  amountPrefix: { fontSize: 28, color: colors.onSurfaceSecondary, fontWeight: '700', marginRight: 4 },
  amountInput: {
    fontSize: 36, fontWeight: '700', color: colors.brandPrimary,
    minWidth: 100, textAlign: 'center', padding: 0,
  },
  msgInput: {
    marginTop: spacing.md,
    backgroundColor: colors.surfaceTertiary,
    borderRadius: radius.md, padding: spacing.md, minHeight: 90,
    textAlignVertical: 'top', color: colors.onSurface, fontSize: typography.size.base,
  },
});
