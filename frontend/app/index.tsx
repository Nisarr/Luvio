import React, { useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, ActivityIndicator, Platform, useWindowDimensions, Linking } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { useAuth } from '@/src/context/AuthContext';
import { colors, radius, spacing, typography } from '@/src/theme/tokens';

/**
 * Root route.
 * - If user is authenticated → jump to /(tabs)/home
 * - If not → show the Luvio landing page (marketing site for luvio.it visitors)
 */
export default function Index() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const isDesktop = width >= 900;

  useEffect(() => {
    if (!loading && user) router.replace('/(tabs)/home');
  }, [user, loading, router]);

  if (loading || user) {
    return (
      <View style={styles.splash} testID="index-splash">
        <ActivityIndicator color={colors.brandPrimary} size="large" />
      </View>
    );
  }

  const discovery = [
    { icon: 'briefcase' as const, label: 'Find Work',    sub: 'Jobs near you',       bg: '#E7F0EA', pill: '#4E7A3A' },
    { icon: 'hand-right' as const, label: 'Get Help',    sub: 'Post a small job',    bg: '#FFF3E4', pill: '#E07A2B' },
    { icon: 'storefront' as const, label: 'Buy & Sell',  sub: 'Local marketplace',   bg: '#FFF9DB', pill: '#C69C1F' },
    { icon: 'gift' as const,      label: 'Give Away',    sub: 'Share for free',      bg: '#EDE7FF', pill: '#6E4CFF' },
  ];

  const features = [
    { icon: 'shield-checkmark' as const, title: 'Trusted community', text: 'Verified phone & email badges, ratings, and reviews for every member.' },
    { icon: 'lock-closed' as const,     title: 'Secure payments',    text: 'Payments held in escrow until you confirm the job is done. Cash, card, Apple Pay, Google Pay.' },
    { icon: 'globe' as const,           title: 'Multi-country ready', text: 'Local currency and language auto-detected. Works in Italy, Bangladesh, India, USA & more.' },
    { icon: 'chatbubbles' as const,     title: 'Real-time chat',     text: 'Message workers or sellers instantly. Share photos and location.' },
    { icon: 'map' as const,             title: 'Location-aware',     text: 'See jobs and items on an interactive map with distance filters (1/5/10/20 km).' },
    { icon: 'people' as const,          title: 'For neighbors',      text: 'Help each other with everyday tasks — carrying groceries, walking a dog, moving furniture.' },
  ];

  const countries = [
    { flag: '🇮🇹', name: 'Italy',        cur: '€50'   },
    { flag: '🇧🇩', name: 'Bangladesh',   cur: '৳1,000' },
    { flag: '🇮🇳', name: 'India',        cur: '₹1,500' },
    { flag: '🇺🇸', name: 'USA',          cur: '$40'   },
    { flag: '🇬🇧', name: 'UK',           cur: '£30'   },
    { flag: '🇦🇪', name: 'UAE',          cur: 'AED 200' },
  ];

  const openStore = (kind: 'ios' | 'android') => {
    // Placeholder store URLs — replace with real ones after publish
    const url = kind === 'ios'
      ? 'https://apps.apple.com/app/luvio/id0000000000'
      : 'https://play.google.com/store/apps/details?id=com.emergent.nearbywork.e9nq6d';
    Linking.openURL(url).catch(() => {});
  };

  return (
    <View style={styles.root}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        {/* Top nav */}
        <SafeAreaView edges={['top']} style={styles.navWrap}>
          <View style={[styles.nav, isDesktop && styles.navDesktop]}>
            <View style={styles.brandRow}>
              <Image source={require('../assets/brand/luvio-logo.png')} style={styles.brandLogo} contentFit="contain" />
              <Text style={styles.brandName}>Luvio</Text>
            </View>
            <View style={styles.navActions}>
              {isDesktop && (
                <>
                  <Pressable onPress={() => router.push('/about' as any)}><Text style={styles.navLink}>About</Text></Pressable>
                  <Pressable onPress={() => router.push('/premium' as any)}><Text style={styles.navLink}>Premium</Text></Pressable>
                  <Pressable onPress={() => router.push('/business' as any)}><Text style={styles.navLink}>Business</Text></Pressable>
                  <Pressable onPress={() => router.push('/legal' as any)}><Text style={styles.navLink}>Legal</Text></Pressable>
                </>
              )}
              <Pressable style={styles.loginBtn} onPress={() => router.push('/(auth)/login' as any)} testID="landing-login">
                <Text style={styles.loginBtnText}>Log in</Text>
              </Pressable>
              <Pressable style={styles.signupBtn} onPress={() => router.push('/(auth)/signup' as any)} testID="landing-signup">
                <Text style={styles.signupBtnText}>Get started</Text>
              </Pressable>
            </View>
          </View>
        </SafeAreaView>

        {/* Hero */}
        <View style={[styles.hero, isDesktop && styles.heroDesktop]}>
          <View style={[styles.heroText, isDesktop && { flex: 1, paddingRight: 40 }]}>
            <Text style={styles.heroTagline}>People helping people</Text>
            <Text style={styles.heroTitle}>Connect with your{'\n'}community</Text>
            <Text style={styles.heroSub}>
              Luvio is the neighborhood app for finding local jobs, hiring trusted help,
              buying, selling, and giving away items — all near you.
            </Text>
            <View style={styles.heroCtas}>
              <Pressable style={styles.primaryCta} onPress={() => router.push('/(auth)/signup' as any)} testID="hero-signup">
                <Ionicons name="rocket" size={16} color="#fff" />
                <Text style={styles.primaryCtaText}>Get started free</Text>
              </Pressable>
              <Pressable style={styles.secondaryCta} onPress={() => router.push('/about' as any)} testID="hero-learn">
                <Text style={styles.secondaryCtaText}>Learn more</Text>
                <Ionicons name="chevron-forward" size={14} color={colors.brandPrimary} />
              </Pressable>
            </View>
            <View style={styles.storeBadges}>
              {Platform.OS === 'web' ? (
                <>
                  <Pressable style={styles.storeBtn} onPress={() => openStore('ios')} testID="store-ios">
                    <Ionicons name="logo-apple" size={22} color="#fff" />
                    <View>
                      <Text style={styles.storeBtnSmall}>Download on the</Text>
                      <Text style={styles.storeBtnBig}>App Store</Text>
                    </View>
                  </Pressable>
                  <Pressable style={styles.storeBtn} onPress={() => openStore('android')} testID="store-android">
                    <Ionicons name="logo-google-playstore" size={20} color="#fff" />
                    <View>
                      <Text style={styles.storeBtnSmall}>Get it on</Text>
                      <Text style={styles.storeBtnBig}>Google Play</Text>
                    </View>
                  </Pressable>
                </>
              ) : null}
            </View>
          </View>
          <View style={[styles.heroArt, isDesktop && { flex: 1 }]}>
            <View style={styles.phoneMock}>
              <View style={styles.phoneNotch} />
              <Image source={require('../assets/brand/luvio-logo.png')} style={styles.phoneLogo} contentFit="contain" />
              <Text style={styles.phoneTitle}>Jobs near you</Text>
              <Text style={styles.phoneSub}>📍 Treviso</Text>
              {[
                { icon: 'leaf' as const, title: 'Garden work',        price: '€30' },
                { icon: 'build' as const, title: 'Furniture assembly', price: '€50' },
                { icon: 'sparkles' as const, title: 'House cleaning',   price: '€40' },
              ].map((j, i) => (
                <View key={i} style={styles.phoneJob}>
                  <View style={styles.phoneJobIcon}><Ionicons name={j.icon} size={14} color={colors.onBrandTertiary} /></View>
                  <Text style={styles.phoneJobTitle}>{j.title}</Text>
                  <Text style={styles.phoneJobPrice}>{j.price}</Text>
                </View>
              ))}
            </View>
          </View>
        </View>

        {/* Discovery grid */}
        <View style={styles.section}>
          <Text style={styles.sectionEyebrow}>WHAT LUVIO DOES</Text>
          <Text style={styles.sectionTitle}>Four simple ways to connect</Text>
          <View style={[styles.discoveryGrid, isDesktop && styles.discoveryGridDesktop]}>
            {discovery.map((d, i) => (
              <View key={i} style={[styles.discoveryCard, { backgroundColor: d.bg }, isDesktop && { width: '23%' }]}>
                <View style={[styles.discoveryIcon, { backgroundColor: d.pill }]}>
                  <Ionicons name={d.icon} size={20} color="#fff" />
                </View>
                <Text style={styles.discoveryLabel}>{d.label}</Text>
                <Text style={styles.discoverySub}>{d.sub}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* Features */}
        <View style={styles.section}>
          <Text style={styles.sectionEyebrow}>WHY LUVIO</Text>
          <Text style={styles.sectionTitle}>Trusted, simple, local</Text>
          <View style={[styles.featureGrid, isDesktop && styles.featureGridDesktop]}>
            {features.map((f, i) => (
              <View key={i} style={[styles.featureCard, isDesktop && { width: '31%' }]}>
                <View style={styles.featureIcon}>
                  <Ionicons name={f.icon} size={22} color={colors.onBrandPrimary} />
                </View>
                <Text style={styles.featureTitle}>{f.title}</Text>
                <Text style={styles.featureText}>{f.text}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* Multi-country */}
        <View style={[styles.section, styles.countrySection]}>
          <Text style={styles.sectionEyebrow}>MULTI-COUNTRY</Text>
          <Text style={styles.sectionTitle}>Your currency, your language</Text>
          <Text style={styles.sectionLead}>13 languages · 25 currencies · works anywhere in the world.</Text>
          <View style={styles.countryRow}>
            {countries.map((c, i) => (
              <View key={i} style={styles.countryChip}>
                <Text style={styles.countryFlag}>{c.flag}</Text>
                <Text style={styles.countryName}>{c.name}</Text>
                <Text style={styles.countryCur}>{c.cur}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* Trust */}
        <View style={styles.section}>
          <Text style={styles.sectionEyebrow}>TRUST &amp; SAFETY</Text>
          <Text style={styles.sectionTitle}>Feel safe every step</Text>
          <View style={styles.trustBadges}>
            {['Phone verified', 'Email verified', 'Ratings & reviews', 'Report & block', 'Escrow payments', 'Secure profiles'].map((t, i) => (
              <View key={i} style={styles.trustPill}>
                <Ionicons name="shield-checkmark" size={12} color="#fff" />
                <Text style={styles.trustPillText}>{t}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* Big CTA */}
        <View style={styles.bigCta}>
          <Text style={styles.bigCtaTitle}>Ready to help your community?</Text>
          <Text style={styles.bigCtaSub}>Create your Luvio account in 30 seconds — free forever.</Text>
          <View style={styles.bigCtaBtns}>
            <Pressable style={styles.bigCtaPrimary} onPress={() => router.push('/(auth)/signup' as any)}>
              <Text style={styles.bigCtaPrimaryText}>Sign up</Text>
            </Pressable>
            <Pressable style={styles.bigCtaSecondary} onPress={() => router.push('/(auth)/login' as any)}>
              <Text style={styles.bigCtaSecondaryText}>Log in</Text>
            </Pressable>
          </View>
        </View>

        {/* Footer */}
        <View style={styles.footer}>
          <View style={[styles.footerRow, isDesktop && styles.footerRowDesktop]}>
            <View style={styles.footerCol}>
              <View style={styles.brandRow}>
                <Image source={require('../assets/brand/luvio-logo.png')} style={styles.brandLogo} contentFit="contain" />
                <Text style={[styles.brandName, { color: '#fff' }]}>Luvio</Text>
              </View>
              <Text style={styles.footerTag}>People helping people. Made with ❤️ for local communities.</Text>
              <Text style={styles.footerTag}>© {new Date().getFullYear()} Luvio · luvio.it</Text>
            </View>
            <View style={styles.footerCol}>
              <Text style={styles.footerTitle}>Product</Text>
              <Pressable onPress={() => router.push('/about' as any)}><Text style={styles.footerLink}>About</Text></Pressable>
              <Pressable onPress={() => router.push('/premium' as any)}><Text style={styles.footerLink}>Premium</Text></Pressable>
              <Pressable onPress={() => router.push('/business' as any)}><Text style={styles.footerLink}>Business</Text></Pressable>
              <Pressable onPress={() => router.push('/map' as any)}><Text style={styles.footerLink}>Map</Text></Pressable>
            </View>
            <View style={styles.footerCol}>
              <Text style={styles.footerTitle}>Legal</Text>
              <Pressable onPress={() => router.push('/legal/privacy' as any)}><Text style={styles.footerLink}>Privacy Policy</Text></Pressable>
              <Pressable onPress={() => router.push('/legal/terms' as any)}><Text style={styles.footerLink}>Terms &amp; Conditions</Text></Pressable>
              <Pressable onPress={() => router.push('/legal/guidelines' as any)}><Text style={styles.footerLink}>Community Guidelines</Text></Pressable>
              <Pressable onPress={() => router.push('/legal/refund' as any)}><Text style={styles.footerLink}>Refund Policy</Text></Pressable>
              <Pressable onPress={() => router.push('/legal/cookies' as any)}><Text style={styles.footerLink}>Cookie Policy</Text></Pressable>
              <Pressable onPress={() => router.push('/legal/delete-account' as any)}><Text style={styles.footerLink}>Delete Account</Text></Pressable>
            </View>
            <View style={styles.footerCol}>
              <Text style={styles.footerTitle}>Contact</Text>
              <Pressable onPress={() => Linking.openURL('mailto:support@luvio.it')}><Text style={styles.footerLink}>support@luvio.it</Text></Pressable>
              <Pressable onPress={() => Linking.openURL('mailto:refunds@luvio.it')}><Text style={styles.footerLink}>refunds@luvio.it</Text></Pressable>
              <Pressable onPress={() => Linking.openURL('mailto:safety@luvio.it')}><Text style={styles.footerLink}>safety@luvio.it</Text></Pressable>
              <Pressable onPress={() => Linking.openURL('mailto:hello@luvio.it')}><Text style={styles.footerLink}>hello@luvio.it</Text></Pressable>
            </View>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#FFFFFF' },
  splash: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface },
  scroll: { paddingBottom: 0 },

  navWrap: { backgroundColor: '#FFFFFF' },
  nav: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: spacing.lg, paddingVertical: spacing.md,
    borderBottomWidth: 1, borderBottomColor: colors.divider,
  },
  navDesktop: { paddingHorizontal: 48, maxWidth: 1200, width: '100%', alignSelf: 'center' },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  brandLogo: { width: 32, height: 32 },
  brandName: { fontSize: typography.size.lg, fontWeight: '800', color: colors.onSurface },
  navActions: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  navLink: { color: colors.onSurfaceSecondary, fontWeight: '700', fontSize: typography.size.sm, paddingHorizontal: 8 },
  loginBtn: {
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: radius.pill,
    borderWidth: 1, borderColor: colors.border,
  },
  loginBtnText: { color: colors.onSurface, fontWeight: '700', fontSize: 13 },
  signupBtn: {
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: radius.pill,
    backgroundColor: colors.brandPrimary,
  },
  signupBtnText: { color: colors.onBrandPrimary, fontWeight: '800', fontSize: 13 },

  hero: {
    paddingHorizontal: spacing.lg, paddingVertical: 40,
    alignItems: 'center', gap: spacing.lg,
  },
  heroDesktop: {
    flexDirection: 'row', paddingHorizontal: 48, paddingVertical: 80,
    maxWidth: 1200, alignSelf: 'center', width: '100%',
  },
  heroText: { alignItems: 'flex-start', width: '100%' },
  heroTagline: {
    fontSize: 12, fontWeight: '800', letterSpacing: 1.4,
    color: colors.brandPrimary, marginBottom: 8,
  },
  heroTitle: {
    fontSize: 44, fontWeight: '900', color: colors.onSurface,
    lineHeight: 50, marginBottom: 16,
  },
  heroSub: { fontSize: 17, color: colors.onSurfaceSecondary, lineHeight: 26, marginBottom: 24 },
  heroCtas: { flexDirection: 'row', gap: 12, marginBottom: 24, flexWrap: 'wrap' },
  primaryCta: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    paddingHorizontal: 22, paddingVertical: 14, borderRadius: radius.pill,
    backgroundColor: colors.brandPrimary,
  },
  primaryCtaText: { color: colors.onBrandPrimary, fontWeight: '800', fontSize: 15 },
  secondaryCta: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    paddingHorizontal: 20, paddingVertical: 14, borderRadius: radius.pill,
    borderWidth: 1, borderColor: colors.brandPrimary,
  },
  secondaryCtaText: { color: colors.brandPrimary, fontWeight: '800', fontSize: 15 },
  storeBadges: { flexDirection: 'row', gap: 10, flexWrap: 'wrap' },
  storeBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    paddingHorizontal: 14, paddingVertical: 10, borderRadius: 10,
    backgroundColor: '#20261F',
  },
  storeBtnSmall: { color: 'rgba(255,255,255,0.7)', fontSize: 10, fontWeight: '600' },
  storeBtnBig:   { color: '#fff', fontSize: 14, fontWeight: '800' },

  heroArt: { width: '100%', alignItems: 'center' },
  phoneMock: {
    width: 260, borderRadius: 32,
    borderWidth: 10, borderColor: '#20261F',
    backgroundColor: colors.surfaceSecondary,
    padding: 16, alignItems: 'stretch',
    ...Platform.select({
      ios: { shadowColor: '#000', shadowOpacity: 0.15, shadowRadius: 24, shadowOffset: { width: 0, height: 12 } },
      android: { elevation: 10 },
      web: { boxShadow: '0 30px 60px rgba(0,0,0,0.18)' } as any,
    }),
  },
  phoneNotch: {
    width: 80, height: 6, borderRadius: 3,
    backgroundColor: '#20261F', alignSelf: 'center', marginBottom: 12,
  },
  phoneLogo: { width: 50, height: 40, alignSelf: 'center' },
  phoneTitle: { fontSize: 18, fontWeight: '800', color: colors.onSurface, marginTop: 12 },
  phoneSub: { fontSize: 12, color: colors.muted, marginBottom: 12 },
  phoneJob: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    paddingVertical: 8, borderTopWidth: 1, borderTopColor: colors.divider,
  },
  phoneJobIcon: {
    width: 26, height: 26, borderRadius: 13, backgroundColor: colors.brandTertiary,
    alignItems: 'center', justifyContent: 'center',
  },
  phoneJobTitle: { flex: 1, fontSize: 13, fontWeight: '600', color: colors.onSurface },
  phoneJobPrice: { fontSize: 13, fontWeight: '800', color: colors.brandPrimary },

  section: { paddingHorizontal: spacing.lg, paddingVertical: 40, maxWidth: 1200, alignSelf: 'center', width: '100%' },
  sectionEyebrow: {
    fontSize: 11, fontWeight: '800', letterSpacing: 1.4,
    color: colors.brandPrimary, textAlign: 'center', marginBottom: 8,
  },
  sectionTitle: {
    fontSize: 30, fontWeight: '800', color: colors.onSurface,
    textAlign: 'center', marginBottom: 24,
  },
  sectionLead: {
    fontSize: 15, color: colors.onSurfaceSecondary,
    textAlign: 'center', marginTop: -16, marginBottom: 24,
  },

  discoveryGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 12 },
  discoveryGridDesktop: {},
  discoveryCard: {
    width: '48%', padding: spacing.lg, borderRadius: radius.lg, minHeight: 130,
  },
  discoveryIcon: {
    width: 40, height: 40, borderRadius: 20,
    alignItems: 'center', justifyContent: 'center', marginBottom: 8,
  },
  discoveryLabel: { fontSize: 17, fontWeight: '800', color: colors.onSurface },
  discoverySub: { fontSize: 13, color: colors.onSurfaceSecondary, marginTop: 4 },

  featureGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  featureGridDesktop: { justifyContent: 'space-between' },
  featureCard: {
    width: '100%', padding: spacing.lg, borderRadius: radius.lg,
    borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surfaceSecondary,
  },
  featureIcon: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: colors.brandPrimary,
    alignItems: 'center', justifyContent: 'center', marginBottom: 10,
  },
  featureTitle: { fontSize: 17, fontWeight: '800', color: colors.onSurface, marginBottom: 6 },
  featureText: { fontSize: 14, color: colors.onSurfaceSecondary, lineHeight: 20 },

  countrySection: { backgroundColor: '#F7F8F5', maxWidth: undefined, alignSelf: 'stretch' },
  countryRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center' },
  countryChip: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    paddingHorizontal: 14, paddingVertical: 10, borderRadius: radius.pill,
    backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: colors.border,
  },
  countryFlag: { fontSize: 20 },
  countryName: { fontSize: 13, fontWeight: '700', color: colors.onSurface },
  countryCur: { fontSize: 13, fontWeight: '800', color: colors.brandPrimary, marginLeft: 4 },

  trustBadges: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center' },
  trustPill: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    paddingHorizontal: 12, paddingVertical: 8, borderRadius: radius.pill,
    backgroundColor: colors.brandPrimary,
  },
  trustPillText: { color: '#fff', fontWeight: '700', fontSize: 12 },

  bigCta: {
    marginHorizontal: spacing.lg, marginTop: 40,
    padding: 40, borderRadius: 24,
    backgroundColor: colors.brandPrimary, alignItems: 'center',
    maxWidth: 1100, alignSelf: 'center', width: '95%',
  },
  bigCtaTitle: { fontSize: 28, fontWeight: '800', color: colors.onBrandPrimary, textAlign: 'center' },
  bigCtaSub: { fontSize: 15, color: 'rgba(255,255,255,0.9)', marginTop: 8, textAlign: 'center' },
  bigCtaBtns: { flexDirection: 'row', gap: 10, marginTop: 24, flexWrap: 'wrap' },
  bigCtaPrimary: {
    paddingHorizontal: 24, paddingVertical: 14, borderRadius: radius.pill,
    backgroundColor: '#FFFFFF',
  },
  bigCtaPrimaryText: { color: colors.brandPrimary, fontWeight: '800', fontSize: 15 },
  bigCtaSecondary: {
    paddingHorizontal: 24, paddingVertical: 14, borderRadius: radius.pill,
    borderWidth: 1, borderColor: '#FFFFFF',
  },
  bigCtaSecondaryText: { color: '#FFFFFF', fontWeight: '800', fontSize: 15 },

  footer: {
    marginTop: 60, paddingHorizontal: spacing.lg, paddingVertical: 40,
    backgroundColor: '#20261F',
  },
  footerRow: { gap: 32 },
  footerRowDesktop: { flexDirection: 'row', justifyContent: 'space-between', maxWidth: 1200, alignSelf: 'center', width: '100%' },
  footerCol: { gap: 8, minWidth: 200 },
  footerTitle: { color: '#fff', fontWeight: '800', fontSize: 14, marginBottom: 4 },
  footerLink: { color: 'rgba(255,255,255,0.72)', fontSize: 14, paddingVertical: 2 },
  footerTag: { color: 'rgba(255,255,255,0.55)', fontSize: 12, marginTop: 8, lineHeight: 18 },
});
