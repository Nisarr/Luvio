import React from 'react';
import { View, Text, StyleSheet, FlatList, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { LANGUAGES, useI18n, LangCode } from '@/src/i18n';
import { colors, radius, spacing, typography } from '@/src/theme/tokens';

export default function LanguageScreen() {
  const { lang, setLang, t } = useI18n();
  const router = useRouter();

  const onSelect = async (code: LangCode) => {
    await setLang(code);
    router.back();
  };

  return (
    <View style={styles.root} testID="language-screen">
      <SafeAreaView edges={['top']} style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={12} testID="language-back">
          <Ionicons name="chevron-back" size={26} color={colors.onSurface} />
        </Pressable>
        <Text style={styles.title}>{t('language.title')}</Text>
        <View style={{ width: 26 }} />
      </SafeAreaView>
      <Text style={styles.sub}>{t('language.chooseSub')}</Text>
      <FlatList
        data={LANGUAGES}
        keyExtractor={(l) => l.code}
        contentContainerStyle={{ paddingHorizontal: spacing.lg, paddingBottom: spacing.xxl }}
        renderItem={({ item }) => {
          const sel = lang === item.code;
          return (
            <Pressable
              testID={`lang-${item.code}`}
              style={[styles.row, sel && styles.rowSel]}
              onPress={() => onSelect(item.code)}
            >
              <Text style={styles.flag}>{item.flag}</Text>
              <View style={{ flex: 1, marginLeft: spacing.md }}>
                <Text style={styles.native}>{item.native}</Text>
                <Text style={styles.name}>{item.label}{item.rtl ? ' · RTL' : ''}</Text>
              </View>
              {sel ? (
                <Ionicons name="checkmark-circle" size={22} color={colors.brandPrimary} />
              ) : (
                <Ionicons name="ellipse-outline" size={22} color={colors.muted} />
              )}
            </Pressable>
          );
        }}
        ItemSeparatorComponent={() => <View style={{ height: spacing.sm }} />}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.surface },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: spacing.lg, paddingVertical: spacing.md,
    borderBottomWidth: 1, borderBottomColor: colors.divider,
  },
  title: { fontSize: typography.size.lg, fontWeight: '700', color: colors.onSurface },
  sub: { color: colors.onSurfaceTertiary, fontSize: typography.size.sm, paddingHorizontal: spacing.lg, paddingVertical: spacing.md },
  row: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: colors.surfaceSecondary, borderRadius: radius.lg,
    padding: spacing.md, borderWidth: 1, borderColor: colors.border,
  },
  rowSel: { borderColor: colors.brandPrimary, backgroundColor: colors.brandTertiary },
  flag: { fontSize: 28 },
  native: { fontSize: typography.size.base, fontWeight: '700', color: colors.onSurface },
  name: { fontSize: typography.size.sm, color: colors.muted, marginTop: 2 },
});
