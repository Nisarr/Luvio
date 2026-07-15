import React from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Stack, useRouter } from 'expo-router';
import { colors, radius, spacing, typography } from '@/src/theme/tokens';

const LINKS: { icon: keyof typeof Ionicons.glyphMap; label: string; route: string }[] = [
  { icon: 'lock-closed-outline', label: 'Privacy Policy', route: '/legal/privacy' },
  { icon: 'document-text-outline', label: 'Terms & Conditions', route: '/legal/terms' },
  { icon: 'people-outline', label: 'Community Guidelines', route: '/legal/guidelines' },
  { icon: 'settings-outline', label: 'Cookie Policy', route: '/legal/cookies' },
  { icon: 'card-outline', label: 'Refund Policy', route: '/legal/refund' },
  { icon: 'trash-outline', label: 'Delete Account', route: '/legal/delete-account' },
  { icon: 'mail-outline', label: 'Contact Us', route: '/legal/contact' },
  { icon: 'information-circle-outline', label: 'About Luvio', route: '/about' },
];

export default function LegalIndex() {
  const router = useRouter();
  return (
    <View style={styles.root}>
      <Stack.Screen options={{ headerShown: false }} />
      <SafeAreaView edges={['top']} style={styles.headerWrap}>
        <View style={styles.header}>
          <Pressable style={styles.backBtn} onPress={() => router.back()} testID="legal-index-back">
            <Ionicons name="chevron-back" size={22} color={colors.onSurface} />
          </Pressable>
          <Text style={styles.headerTitle}>Legal & Support</Text>
          <View style={{ width: 36 }} />
        </View>
      </SafeAreaView>
      <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: 40 }}>
        {LINKS.map((l) => (
          <Pressable
            key={l.route}
            style={styles.row}
            onPress={() => router.push(l.route as any)}
            testID={`legal-link-${l.route.replace('/', '-')}`}
          >
            <View style={styles.rowIcon}>
              <Ionicons name={l.icon} size={18} color={colors.onBrandTertiary} />
            </View>
            <Text style={styles.rowText}>{l.label}</Text>
            <Ionicons name="chevron-forward" size={16} color={colors.muted} />
          </Pressable>
        ))}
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
  headerTitle: { fontSize: typography.size.lg, fontWeight: '700', color: colors.onSurface },
  row: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.md,
    paddingHorizontal: spacing.md, paddingVertical: 14,
    borderRadius: radius.md,
    borderWidth: 1, borderColor: colors.border,
    backgroundColor: colors.surfaceSecondary,
    marginBottom: spacing.sm,
  },
  rowIcon: {
    width: 34, height: 34, borderRadius: 17,
    backgroundColor: colors.brandTertiary,
    alignItems: 'center', justifyContent: 'center',
  },
  rowText: { flex: 1, fontSize: typography.size.base, color: colors.onSurface, fontWeight: '600' },
});
