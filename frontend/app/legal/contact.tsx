import React from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, Linking } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Stack, useRouter } from 'expo-router';
import { colors, radius, spacing, typography } from '@/src/theme/tokens';

type Row = { icon: keyof typeof Ionicons.glyphMap; label: string; value: string; url?: string };

export default function Contact() {
  const router = useRouter();
  const rows: Row[] = [
    { icon: 'mail-outline', label: 'General Support', value: 'support@luvio.it', url: 'mailto:support@luvio.it' },
    { icon: 'card-outline', label: 'Payments / Refunds', value: 'refunds@luvio.it', url: 'mailto:refunds@luvio.it' },
    { icon: 'shield-outline', label: 'Safety / Trust', value: 'safety@luvio.it', url: 'mailto:safety@luvio.it' },
    { icon: 'business-outline', label: 'Business Enquiries', value: 'hello@luvio.it', url: 'mailto:hello@luvio.it' },
    { icon: 'globe-outline', label: 'Website', value: 'https://luvio.it', url: 'https://luvio.it' },
  ];

  return (
    <View style={styles.root}>
      <Stack.Screen options={{ headerShown: false }} />
      <SafeAreaView edges={['top']} style={styles.headerWrap}>
        <View style={styles.header}>
          <Pressable style={styles.backBtn} onPress={() => router.back()} testID="contact-back">
            <Ionicons name="chevron-back" size={22} color={colors.onSurface} />
          </Pressable>
          <Text style={styles.headerTitle}>Contact Us</Text>
          <View style={{ width: 36 }} />
        </View>
      </SafeAreaView>
      <ScrollView contentContainerStyle={styles.body}>
        <Text style={styles.intro}>
          We\u2019re here to help. Reach out and we\u2019ll get back to you within 48 hours.
        </Text>
        {rows.map((r, i) => (
          <Pressable
            key={i}
            style={styles.row}
            onPress={() => r.url && Linking.openURL(r.url).catch(() => {})}
          >
            <View style={styles.rowIcon}>
              <Ionicons name={r.icon} size={18} color={colors.onBrandTertiary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.rowLabel}>{r.label}</Text>
              <Text style={styles.rowValue}>{r.value}</Text>
            </View>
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
  body: { padding: spacing.lg, paddingBottom: 40 },
  intro: { color: colors.onSurfaceSecondary, marginBottom: spacing.lg, fontSize: typography.size.base, lineHeight: 22 },
  row: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.md,
    paddingHorizontal: spacing.md, paddingVertical: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1, borderColor: colors.border,
    backgroundColor: colors.surfaceSecondary,
    marginBottom: spacing.sm,
  },
  rowIcon: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: colors.brandTertiary,
    alignItems: 'center', justifyContent: 'center',
  },
  rowLabel: { color: colors.muted, fontSize: 12 },
  rowValue: { color: colors.onSurface, fontSize: typography.size.base, fontWeight: '700', marginTop: 2 },
});
