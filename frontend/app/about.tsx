import React from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Stack, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { colors, radius, spacing, typography } from '@/src/theme/tokens';
import { useI18n } from '@/src/i18n';

type Section = {
  icon: keyof typeof Ionicons.glyphMap;
  titleKey: string;
  defaultTitle: string;
  intro: string;
  items: string[];
  extras?: { label: string; items: string[] };
};

export default function About() {
  const router = useRouter();
  const { t } = useI18n();

  const sections: Section[] = [
    {
      icon: 'briefcase-outline',
      titleKey: 'about.section1Title',
      defaultTitle: '1. Local Jobs & Services',
      intro: t('about.section1Intro'),
      items: [
        t('about.jobs.home'),
        t('about.jobs.cleaning'),
        t('about.jobs.gardening'),
        t('about.jobs.moving'),
        t('about.jobs.delivery'),
        t('about.jobs.assembly'),
        t('about.jobs.other'),
      ],
      extras: {
        label: t('about.jobs.postAdd'),
        items: [
          t('about.jobs.description'),
          t('about.jobs.photos'),
          t('about.jobs.location'),
          t('about.jobs.dateTime'),
          t('about.jobs.hours'),
          t('about.jobs.budget'),
        ],
      },
    },
    {
      icon: 'storefront-outline',
      titleKey: 'about.section2Title',
      defaultTitle: '2. Local Marketplace',
      intro: t('about.section2Intro'),
      items: [
        t('about.market.sell'),
        t('about.market.buy'),
        t('about.market.giveAway'),
      ],
      extras: {
        label: t('about.market.examples'),
        items: [
          t('about.market.furniture'),
          t('about.market.electronics'),
          t('about.market.equipment'),
          t('about.market.clothes'),
          t('about.market.household'),
        ],
      },
    },
    {
      icon: 'people-outline',
      titleKey: 'about.section3Title',
      defaultTitle: '3. Community Connection',
      intro: t('about.section3Intro'),
      items: [
        t('about.community.help'),
        t('about.community.findWork'),
        t('about.community.saveMoney'),
        t('about.community.reduceWaste'),
        t('about.community.share'),
      ],
    },
    {
      icon: 'shield-checkmark-outline',
      titleKey: 'about.section4Title',
      defaultTitle: '4. Trust & Safety',
      intro: t('about.section4Intro'),
      items: [
        t('about.trust.otp'),
        t('about.trust.profiles'),
        t('about.trust.reviews'),
        t('about.trust.chat'),
        t('about.trust.payments'),
        t('about.trust.report'),
      ],
    },
  ];

  return (
    <View style={styles.root}>
      <Stack.Screen options={{ headerShown: false }} />
      <SafeAreaView edges={['top']} style={styles.headerWrap}>
        <View style={styles.header}>
          <Pressable style={styles.backBtn} onPress={() => router.back()} testID="about-back">
            <Ionicons name="chevron-back" size={22} color={colors.onSurface} />
          </Pressable>
          <Text style={styles.headerTitle}>{t('about.title')}</Text>
          <View style={{ width: 36 }} />
        </View>
      </SafeAreaView>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.hero}>
          <Image source={require('../assets/brand/luvio-logo.png')} style={styles.heroLogo} contentFit="contain" />
          <Text style={styles.heroTitle}>{t('about.heroTitle')}</Text>
          <Text style={styles.heroSub}>{t('about.heroSub')}</Text>
        </View>

        <Text style={styles.mainPartsLabel}>{t('about.mainParts')}</Text>

        {sections.map((s, idx) => (
          <View key={idx} style={styles.card}>
            <View style={styles.cardHead}>
              <View style={styles.cardIcon}>
                <Ionicons name={s.icon} size={20} color={colors.onBrandTertiary} />
              </View>
              <Text style={styles.cardTitle}>{s.defaultTitle}</Text>
            </View>
            <Text style={styles.intro}>{s.intro}</Text>
            <View style={{ marginTop: spacing.sm }}>
              {s.items.map((item, i) => (
                <View key={i} style={styles.bulletRow}>
                  <View style={styles.bulletDot} />
                  <Text style={styles.bulletText}>{item}</Text>
                </View>
              ))}
            </View>
            {s.extras ? (
              <View style={styles.extras}>
                <Text style={styles.extrasLabel}>{s.extras.label}</Text>
                {s.extras.items.map((item, i) => (
                  <View key={i} style={styles.bulletRow}>
                    <Ionicons name="checkmark-circle" size={14} color={colors.brandPrimary} />
                    <Text style={styles.bulletText}>{item}</Text>
                  </View>
                ))}
              </View>
            ) : null}
          </View>
        ))}

        <View style={styles.footerCard}>
          <Ionicons name="heart" size={18} color={colors.brandPrimary} />
          <Text style={styles.footerText}>{t('about.footer')}</Text>
        </View>

        <Text style={styles.version}>
          Luvio · v1.0.0 {Platform.OS === 'ios' ? '· iOS' : Platform.OS === 'android' ? '· Android' : ''}
        </Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.surface },
  headerWrap: {
    backgroundColor: colors.surfaceSecondary,
    borderBottomWidth: 1, borderBottomColor: colors.divider,
  },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: spacing.md, paddingVertical: spacing.sm,
  },
  backBtn: {
    width: 36, height: 36, borderRadius: 18,
    alignItems: 'center', justifyContent: 'center',
    backgroundColor: colors.surfaceTertiary,
  },
  headerTitle: {
    fontSize: typography.size.lg, fontWeight: '700', color: colors.onSurface,
  },
  content: { padding: spacing.lg, paddingBottom: spacing.xxl },
  hero: {
    backgroundColor: '#FFFFFF',
    borderRadius: radius.lg,
    padding: spacing.lg,
    alignItems: 'center',
    marginBottom: spacing.lg,
    borderWidth: 1, borderColor: colors.border,
  },
  heroLogo: { width: 120, height: 96, marginBottom: spacing.xs },
  heroIcon: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: colors.brandPrimary,
    alignItems: 'center', justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  heroTitle: {
    fontSize: typography.size.xl, fontWeight: '800',
    color: colors.onSurface, textAlign: 'center',
  },
  heroSub: {
    fontSize: typography.size.base, color: colors.onSurfaceSecondary,
    marginTop: spacing.xs, textAlign: 'center', lineHeight: 20,
  },
  mainPartsLabel: {
    fontSize: typography.size.sm, fontWeight: '700',
    color: colors.onSurfaceSecondary, textTransform: 'uppercase',
    letterSpacing: 0.6, marginBottom: spacing.sm, marginLeft: 4,
  },
  card: {
    backgroundColor: colors.surfaceSecondary,
    borderRadius: radius.lg,
    padding: spacing.lg,
    borderWidth: 1, borderColor: colors.border,
    marginBottom: spacing.md,
  },
  cardHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.sm },
  cardIcon: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: colors.brandTertiary,
    alignItems: 'center', justifyContent: 'center',
  },
  cardTitle: { fontSize: typography.size.lg, fontWeight: '700', color: colors.onSurface, flex: 1 },
  intro: { color: colors.onSurfaceSecondary, fontSize: typography.size.base, lineHeight: 20 },
  bulletRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 4 },
  bulletDot: {
    width: 6, height: 6, borderRadius: 3, backgroundColor: colors.brandPrimary,
  },
  bulletText: { flex: 1, color: colors.onSurfaceSecondary, fontSize: typography.size.base, lineHeight: 20 },
  extras: {
    marginTop: spacing.md,
    padding: spacing.md,
    backgroundColor: colors.surfaceTertiary,
    borderRadius: radius.md,
  },
  extrasLabel: {
    fontSize: typography.size.sm, fontWeight: '700',
    color: colors.onSurface, marginBottom: 6,
  },
  footerCard: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.brandTertiary,
    marginTop: spacing.sm,
  },
  footerText: { flex: 1, color: colors.onBrandTertiary, fontSize: typography.size.base, lineHeight: 20 },
  version: {
    marginTop: spacing.lg, textAlign: 'center',
    color: colors.muted, fontSize: typography.size.sm,
  },
});
