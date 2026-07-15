import React from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Stack, useRouter } from 'expo-router';
import { colors, radius, spacing, typography } from '@/src/theme/tokens';

type Section = { heading: string; body: string };

export function LegalPage({ title, updated, sections }: { title: string; updated?: string; sections: Section[] }) {
  const router = useRouter();
  return (
    <View style={styles.root}>
      <Stack.Screen options={{ headerShown: false }} />
      <SafeAreaView edges={['top']} style={styles.headerWrap}>
        <View style={styles.header}>
          <Pressable style={styles.backBtn} onPress={() => router.back()} testID="legal-back">
            <Ionicons name="chevron-back" size={22} color={colors.onSurface} />
          </Pressable>
          <Text style={styles.headerTitle} numberOfLines={1}>{title}</Text>
          <View style={{ width: 36 }} />
        </View>
      </SafeAreaView>
      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        <Text style={styles.pageTitle}>{title}</Text>
        {updated ? <Text style={styles.updated}>Last updated: {updated}</Text> : null}
        {sections.map((s, i) => (
          <View key={i} style={styles.section}>
            <Text style={styles.h2}>{s.heading}</Text>
            <Text style={styles.p}>{s.body}</Text>
          </View>
        ))}
        <View style={{ height: 40 }} />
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
  headerTitle: { fontSize: typography.size.lg, fontWeight: '700', color: colors.onSurface, flex: 1, textAlign: 'center' },
  body: { padding: spacing.lg, paddingBottom: 40 },
  pageTitle: { fontSize: typography.size.xxl, fontWeight: '800', color: colors.onSurface, marginBottom: 4 },
  updated: { fontSize: typography.size.sm, color: colors.muted, marginBottom: spacing.lg },
  section: { marginBottom: spacing.lg },
  h2: { fontSize: typography.size.lg, fontWeight: '700', color: colors.onSurface, marginBottom: 6 },
  p: { fontSize: typography.size.base, color: colors.onSurfaceSecondary, lineHeight: 22 },
});
