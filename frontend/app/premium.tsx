import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, Alert, ActivityIndicator, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Stack, useRouter } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '@/src/context/AuthContext';
import { apiFetch } from '@/src/api/client';
import { formatMoney } from '@/src/utils/currency';
import { colors, radius, spacing, typography } from '@/src/theme/tokens';

type Plans = {
  premium: Record<string, { price: number; label: string; months: number }>;
  business: Record<string, { price: number; label: string; months: number; max_jobs?: number | null }>;
};

export default function Premium() {
  const router = useRouter();
  const { token, user, setUser } = useAuth();
  const [plans, setPlans] = useState<Plans | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const p = await apiFetch<Plans>('/subscriptions/plans', { token: token || undefined });
        setPlans(p);
      } catch {}
    })();
  }, [token]);

  const subscribe = async (tier: string) => {
    setBusy(tier);
    try {
      // SEC-002: step 1 — request checkout session
      const res = await apiFetch<any>('/subscriptions/premium', {
        method: 'POST', token: token || undefined,
        body: { tier },
      });
      if (res?.requires_payment && res.checkout_url && res.session_id) {
        if (Platform.OS === 'web') {
          if (typeof window !== 'undefined') window.open(res.checkout_url, '_blank');
        } else {
          await WebBrowser.openBrowserAsync(res.checkout_url);
        }
        // SEC-002: step 2 — confirm after payment
        setTimeout(async () => {
          try {
            const confirmed = await apiFetch<any>('/subscriptions/premium', {
              method: 'POST', token: token || undefined,
              body: { tier, session_id: res.session_id },
            });
            if (confirmed?.ok) {
              if (user) setUser({ ...user, is_premium: true, premium_tier: tier });
              Alert.alert(
                'Welcome to Premium!',
                `${confirmed.premium_tier?.toUpperCase()} activated until ${new Date(confirmed.premium_until).toLocaleDateString()}.`,
              );
              router.back();
            }
          } catch (err: any) {
            Alert.alert('Payment not completed', err?.message || 'Please try again.');
          } finally { setBusy(null); }
        }, 3000);
        return;
      }
      // Fallback for legacy flow (should not happen after SEC-002)
      if (res?.ok) {
        if (user) setUser({ ...user, is_premium: true, premium_tier: tier });
        Alert.alert('Activated!', `${res.premium_tier?.toUpperCase()} activated.`);
        router.back();
      }
    } catch (e: any) {
      Alert.alert('Subscribe failed', e?.message || 'Try again.');
    } finally {
      // Note: for the two-step flow, busy is cleared in the setTimeout branch
      if (!busy) setBusy(null);
    }
  };

  const perks = [
    { icon: 'star', text: 'Premium badge on your profile' },
    { icon: 'trending-up-outline', text: 'Higher ranking in search results' },
    { icon: 'eye-outline', text: 'More profile visibility (2x more views)' },
    { icon: 'images-outline', text: 'Portfolio with up to 12 photos' },
    { icon: 'calendar-outline', text: 'Availability calendar' },
    { icon: 'medal-outline', text: 'Add unlimited skills' },
    { icon: 'bulb-outline', text: 'Personalized job recommendations' },
    { icon: 'shield-checkmark-outline', text: 'Priority customer support' },
  ] as const;

  return (
    <View style={styles.root}>
      <Stack.Screen options={{ headerShown: false }} />
      <SafeAreaView edges={['top']} style={styles.headerWrap}>
        <View style={styles.header}>
          <Pressable style={styles.backBtn} onPress={() => router.back()} testID="premium-back">
            <Ionicons name="chevron-back" size={22} color={colors.onSurface} />
          </Pressable>
          <Text style={styles.headerTitle}>Luvio Premium</Text>
          <View style={{ width: 36 }} />
        </View>
      </SafeAreaView>

      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        <View style={styles.hero}>
          <View style={styles.crownWrap}>
            <Ionicons name="star" size={26} color="#FFF" />
          </View>
          <Text style={styles.heroTitle}>Unlock the Premium experience</Text>
          <Text style={styles.heroSub}>Get seen 2x more, stand out with the premium badge, and unlock advanced profile tools.</Text>
        </View>

        <Text style={styles.perksTitle}>What you get</Text>
        <View style={styles.perksList}>
          {perks.map((p, i) => (
            <View key={i} style={styles.perkRow}>
              <View style={styles.perkIcon}>
                <Ionicons name={p.icon as any} size={16} color={colors.onBrandPrimary} />
              </View>
              <Text style={styles.perkText}>{p.text}</Text>
            </View>
          ))}
        </View>

        <Text style={styles.perksTitle}>Choose your plan</Text>
        {plans && Object.entries(plans.premium).map(([key, p]) => (
          <Pressable
            key={key}
            style={[styles.planCard, key === 'yearly' && styles.planCardHighlight]}
            onPress={() => subscribe(key)}
            disabled={busy !== null}
            testID={`premium-plan-${key}`}
          >
            <View style={{ flex: 1 }}>
              <Text style={styles.planName}>{p.label}</Text>
              <Text style={styles.planPrice}>
                {formatMoney(p.price, 'USD')} / {p.months === 12 ? 'year' : 'month'}
              </Text>
              {key === 'yearly' && <Text style={styles.planSave}>SAVE 17% ✨</Text>}
            </View>
            {busy === key ? (
              <ActivityIndicator color={colors.brandPrimary} />
            ) : (
              <View style={styles.planCta}>
                <Text style={styles.planCtaText}>Choose</Text>
              </View>
            )}
          </Pressable>
        ))}

        <Text style={styles.disclaimer}>
          Secure payment via Stripe. You will be redirected to complete the transaction.
        </Text>

        <Pressable style={styles.bizLink} onPress={() => router.push('/business' as any)} testID="go-business">
          <Ionicons name="business" size={16} color={colors.brandPrimary} />
          <Text style={styles.bizLinkText}>Looking for a business account? →</Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.surface },
  headerWrap: { backgroundColor: colors.surfaceSecondary, borderBottomWidth: 1, borderBottomColor: colors.divider },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  backBtn: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surfaceTertiary },
  headerTitle: { fontSize: typography.size.lg, fontWeight: '700', color: colors.onSurface },
  body: { padding: spacing.lg, paddingBottom: 40 },
  hero: {
    backgroundColor: '#20261F', padding: spacing.lg, borderRadius: radius.lg,
    alignItems: 'center', marginBottom: spacing.lg,
  },
  crownWrap: {
    width: 56, height: 56, borderRadius: 28,
    backgroundColor: '#C69C1F', alignItems: 'center', justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  heroTitle: { color: '#fff', fontSize: typography.size.xxl, fontWeight: '800', textAlign: 'center' },
  heroSub: { color: 'rgba(255,255,255,0.75)', fontSize: 14, textAlign: 'center', marginTop: 6, lineHeight: 20 },
  perksTitle: { fontSize: typography.size.lg, fontWeight: '700', color: colors.onSurface, marginBottom: spacing.sm, marginTop: spacing.md },
  perksList: { gap: 8 },
  perkRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 4 },
  perkIcon: { width: 28, height: 28, borderRadius: 14, backgroundColor: colors.brandPrimary, alignItems: 'center', justifyContent: 'center' },
  perkText: { flex: 1, color: colors.onSurface, fontSize: typography.size.base },
  planCard: {
    flexDirection: 'row', alignItems: 'center', padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1, borderColor: colors.border,
    backgroundColor: colors.surfaceSecondary,
    marginBottom: 8,
  },
  planCardHighlight: { borderColor: '#C69C1F', backgroundColor: '#FFF8E1' },
  planName: { fontSize: typography.size.base, fontWeight: '800', color: colors.onSurface },
  planPrice: { fontSize: typography.size.lg, fontWeight: '800', color: colors.brandPrimary, marginTop: 2 },
  planSave: { fontSize: 11, fontWeight: '800', color: '#C69C1F', marginTop: 4, letterSpacing: 0.5 },
  planCta: { backgroundColor: colors.brandPrimary, paddingHorizontal: 14, paddingVertical: 8, borderRadius: radius.pill },
  planCtaText: { color: colors.onBrandPrimary, fontWeight: '800', fontSize: 13 },
  disclaimer: { color: colors.muted, fontSize: 11, marginTop: spacing.md, textAlign: 'center' },
  bizLink: {
    marginTop: spacing.xl, flexDirection: 'row', alignItems: 'center', gap: 6,
    justifyContent: 'center', paddingVertical: 12,
  },
  bizLinkText: { color: colors.brandPrimary, fontWeight: '700', fontSize: typography.size.base },
});
