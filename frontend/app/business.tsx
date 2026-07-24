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
  business: Record<string, { price: number; label: string; months: number; max_jobs?: number | null }>;
};

export default function Business() {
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
      const res = await apiFetch<any>('/subscriptions/business', {
        method: 'POST', token: token || undefined,
        body: { tier },
      });
      if (res?.requires_payment && res.checkout_url && res.session_id) {
        if (Platform.OS === 'web') {
          if (typeof window !== 'undefined') window.open(res.checkout_url, '_blank');
        } else {
          await WebBrowser.openBrowserAsync(res.checkout_url);
        }
        // SEC-002: step 2 — confirm activation with session_id
        setTimeout(async () => {
          try {
            const confirmed = await apiFetch<any>('/subscriptions/business', {
              method: 'POST', token: token || undefined,
              body: { tier, session_id: res.session_id },
            });
            if (confirmed?.ok) {
              if (user) setUser({ ...user, is_business: true, business_tier: tier, account_type: 'business' });
              Alert.alert('Welcome!', `Business account ${confirmed.business_tier?.toUpperCase()} activated.`);
              router.back();
            }
          } catch (err: any) {
            Alert.alert('Payment not completed', err?.message || 'Please try again.');
          } finally { setBusy(null); }
        }, 3000);
        return;
      }
      if (res?.ok) {
        if (user) setUser({ ...user, is_business: true, business_tier: tier, account_type: 'business' });
        Alert.alert('Welcome!', `Business account ${res.business_tier?.toUpperCase()} activated.`);
        router.back();
      }
    } catch (e: any) {
      Alert.alert('Failed', e?.message || 'Try again.');
    } finally {
      if (!busy) setBusy(null);
    }
  };

  const perks = [
    { icon: 'checkmark-badge-outline', text: 'Verified business badge' },
    { icon: 'trending-up-outline', text: 'Priority in search results' },
    { icon: 'briefcase-outline', text: 'Post many jobs at once' },
    { icon: 'people-outline', text: 'Employee hiring tools' },
    { icon: 'stats-chart-outline', text: 'Analytics dashboard' },
    { icon: 'headset-outline', text: 'Dedicated account manager' },
  ] as const;

  return (
    <View style={styles.root}>
      <Stack.Screen options={{ headerShown: false }} />
      <SafeAreaView edges={['top']} style={styles.headerWrap}>
        <View style={styles.header}>
          <Pressable style={styles.backBtn} onPress={() => router.back()} testID="business-back">
            <Ionicons name="chevron-back" size={22} color={colors.onSurface} />
          </Pressable>
          <Text style={styles.headerTitle}>Business Account</Text>
          <View style={{ width: 36 }} />
        </View>
      </SafeAreaView>

      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        <View style={styles.hero}>
          <View style={styles.crownWrap}>
            <Ionicons name="business" size={26} color="#FFF" />
          </View>
          <Text style={styles.heroTitle}>Grow your business on Luvio</Text>
          <Text style={styles.heroSub}>Perfect for restaurants, cleaning companies, shops, and service providers.</Text>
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
        {plans && Object.entries(plans.business).map(([key, p]) => (
          <Pressable
            key={key}
            style={[styles.planCard, key === 'growth' && styles.planCardHighlight]}
            onPress={() => subscribe(key)}
            disabled={busy !== null}
            testID={`business-plan-${key}`}
          >
            <View style={{ flex: 1 }}>
              <Text style={styles.planName}>{p.label}</Text>
              <Text style={styles.planPrice}>{formatMoney(p.price, 'USD')} / month</Text>
              <Text style={styles.planSub}>{p.max_jobs == null ? 'Unlimited jobs' : `Up to ${p.max_jobs} jobs`}</Text>
              {key === 'growth' && <Text style={styles.planSave}>MOST POPULAR ★</Text>}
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
          Secure payment via Stripe. You will be redirected to complete the transaction. In production, business verification (VAT ID / license) will also be required.
        </Text>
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
  hero: { backgroundColor: '#4E7A3A', padding: spacing.lg, borderRadius: radius.lg, alignItems: 'center', marginBottom: spacing.lg },
  crownWrap: { width: 56, height: 56, borderRadius: 28, backgroundColor: 'rgba(255,255,255,0.15)', alignItems: 'center', justifyContent: 'center', marginBottom: spacing.sm },
  heroTitle: { color: '#fff', fontSize: typography.size.xxl, fontWeight: '800', textAlign: 'center' },
  heroSub: { color: 'rgba(255,255,255,0.85)', fontSize: 14, textAlign: 'center', marginTop: 6, lineHeight: 20 },
  perksTitle: { fontSize: typography.size.lg, fontWeight: '700', color: colors.onSurface, marginBottom: spacing.sm, marginTop: spacing.md },
  perksList: { gap: 8 },
  perkRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 4 },
  perkIcon: { width: 28, height: 28, borderRadius: 14, backgroundColor: colors.brandPrimary, alignItems: 'center', justifyContent: 'center' },
  perkText: { flex: 1, color: colors.onSurface, fontSize: typography.size.base },
  planCard: {
    flexDirection: 'row', alignItems: 'center', padding: spacing.md,
    borderRadius: radius.md, borderWidth: 1, borderColor: colors.border,
    backgroundColor: colors.surfaceSecondary, marginBottom: 8,
  },
  planCardHighlight: { borderColor: colors.brandPrimary, backgroundColor: '#F0F7EA' },
  planName: { fontSize: typography.size.base, fontWeight: '800', color: colors.onSurface },
  planPrice: { fontSize: typography.size.lg, fontWeight: '800', color: colors.brandPrimary, marginTop: 2 },
  planSub: { fontSize: 12, color: colors.onSurfaceSecondary, marginTop: 2 },
  planSave: { fontSize: 11, fontWeight: '800', color: colors.brandPrimary, marginTop: 4, letterSpacing: 0.5 },
  planCta: { backgroundColor: colors.brandPrimary, paddingHorizontal: 14, paddingVertical: 8, borderRadius: radius.pill },
  planCtaText: { color: colors.onBrandPrimary, fontWeight: '800', fontSize: 13 },
  disclaimer: { color: colors.muted, fontSize: 11, marginTop: spacing.md, textAlign: 'center', lineHeight: 16 },
});
