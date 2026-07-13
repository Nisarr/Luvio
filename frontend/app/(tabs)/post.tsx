import React from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { colors, radius, spacing, typography, shadows } from '@/src/theme/tokens';

export default function PostChooser() {
  const router = useRouter();
  return (
    <View style={styles.root} testID="post-chooser-screen">
      <SafeAreaView edges={['top']} style={styles.header}>
        <Text style={styles.h1}>What are you posting?</Text>
        <Text style={styles.sub}>Get help from your neighbors or offer something to the community.</Text>
      </SafeAreaView>
      <ScrollView contentContainerStyle={{ padding: spacing.lg }}>
        <Pressable
          testID="chooser-post-job"
          style={styles.optionCard}
          onPress={() => router.push('/post-job')}
        >
          <View style={[styles.iconBox, { backgroundColor: colors.brandPrimary }]}>
            <Ionicons name="briefcase" size={28} color={colors.onBrandPrimary} />
          </View>
          <View style={{ flex: 1, marginLeft: spacing.lg }}>
            <Text style={styles.optionTitle}>Post a job</Text>
            <Text style={styles.optionSub}>Need cleaning, moving, repairs, or help? Post it & get offers from nearby workers.</Text>
          </View>
          <Ionicons name="chevron-forward" size={22} color={colors.muted} />
        </Pressable>

        <Pressable
          testID="chooser-post-item"
          style={styles.optionCard}
          onPress={() => router.push('/post-item')}
        >
          <View style={[styles.iconBox, { backgroundColor: colors.brandSecondary }]}>
            <Ionicons name="storefront" size={28} color={colors.onBrandSecondary} />
          </View>
          <View style={{ flex: 1, marginLeft: spacing.lg }}>
            <Text style={styles.optionTitle}>Sell or give away an item</Text>
            <Text style={styles.optionSub}>List items you want to sell — or offer for free to someone nearby.</Text>
          </View>
          <Ionicons name="chevron-forward" size={22} color={colors.muted} />
        </Pressable>

        <View style={styles.tipCard}>
          <Ionicons name="bulb-outline" size={18} color={colors.brandPrimary} />
          <Text style={styles.tipText}>
            Posting is free. You can chat with anyone interested and choose who to work with.
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.surface },
  header: {
    paddingHorizontal: spacing.lg, paddingBottom: spacing.md,
    borderBottomWidth: 1, borderBottomColor: colors.divider,
  },
  h1: { fontSize: typography.size.xxl, fontWeight: '700', color: colors.onSurface, marginTop: spacing.sm },
  sub: { fontSize: typography.size.base, color: colors.onSurfaceTertiary, marginTop: 4 },
  optionCard: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: colors.surfaceSecondary,
    borderRadius: radius.lg, padding: spacing.lg,
    borderWidth: 1, borderColor: colors.border,
    marginBottom: spacing.md,
    ...shadows.soft,
  },
  iconBox: {
    width: 60, height: 60, borderRadius: radius.md,
    alignItems: 'center', justifyContent: 'center',
  },
  optionTitle: { fontSize: typography.size.lg, fontWeight: '700', color: colors.onSurface, marginBottom: 4 },
  optionSub: { fontSize: typography.size.sm, color: colors.onSurfaceTertiary, lineHeight: 18 },
  tipCard: {
    flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm,
    backgroundColor: colors.brandTertiary, borderRadius: radius.md,
    padding: spacing.md, marginTop: spacing.md,
  },
  tipText: { flex: 1, color: colors.onBrandTertiary, fontSize: typography.size.sm, lineHeight: 20 },
});
