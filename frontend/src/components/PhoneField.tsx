import React, { useMemo, useState } from 'react';
import { View, Text, StyleSheet, Pressable, Modal, TextInput, FlatList, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { COUNTRIES, Country, flagFor } from '../data/countries';
import { colors, radius, spacing, typography } from '../theme/tokens';

type Props = {
  country: Country;
  onChangeCountry: (c: Country) => void;
  number: string;
  onChangeNumber: (n: string) => void;
  label?: string;
  placeholder?: string;
  testID?: string;
  error?: string;
};

export function PhoneField({
  country, onChangeCountry, number, onChangeNumber,
  label, placeholder, testID, error,
}: Props) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');

  const filtered = useMemo(() => {
    if (!q.trim()) return COUNTRIES;
    const s = q.trim().toLowerCase();
    return COUNTRIES.filter(c =>
      c.name.toLowerCase().includes(s) ||
      c.dial.includes(s) ||
      c.code.toLowerCase() === s
    );
  }, [q]);

  const handleNumberChange = (raw: string) => {
    // Strip anything that isn't a digit or space/hyphen
    const cleaned = raw.replace(/[^0-9 \-]/g, '');
    onChangeNumber(cleaned);
  };

  return (
    <View style={styles.wrap}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <View style={[styles.row, error ? { borderColor: colors.error } : null]}>
        <Pressable
          testID={testID ? `${testID}-country` : 'phone-country'}
          style={styles.selector}
          onPress={() => setOpen(true)}
        >
          <Text style={styles.flag}>{flagFor(country.code)}</Text>
          <Text style={styles.dial}>{country.dial}</Text>
          <Ionicons name="chevron-down" size={14} color={colors.muted} />
        </Pressable>
        <View style={styles.divider} />
        <TextInput
          testID={testID}
          style={styles.input}
          value={number}
          onChangeText={handleNumberChange}
          keyboardType="phone-pad"
          placeholder={placeholder || 'Phone number'}
          placeholderTextColor={colors.muted}
        />
      </View>
      {error ? <Text style={styles.errorText}>{error}</Text> : null}

      <Modal transparent visible={open} animationType="slide" onRequestClose={() => setOpen(false)}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.modalBg}>
          <Pressable style={{ flex: 1 }} onPress={() => setOpen(false)} />
          <SafeAreaView edges={['bottom']} style={styles.sheet}>
            <View style={styles.sheetHandle} />
            <Text style={styles.sheetTitle}>Select country</Text>
            <View style={styles.searchBar}>
              <Ionicons name="search" size={18} color={colors.muted} />
              <TextInput
                testID="phone-country-search"
                style={styles.searchInput}
                value={q}
                onChangeText={setQ}
                placeholder="Search country or code"
                placeholderTextColor={colors.muted}
                autoFocus
              />
              {q ? (
                <Pressable onPress={() => setQ('')} hitSlop={8}>
                  <Ionicons name="close-circle" size={18} color={colors.muted} />
                </Pressable>
              ) : null}
            </View>
            <FlatList
              data={filtered}
              keyExtractor={(c) => c.code}
              keyboardShouldPersistTaps="handled"
              style={{ maxHeight: 480 }}
              renderItem={({ item }) => {
                const sel = item.code === country.code;
                return (
                  <Pressable
                    testID={`country-${item.code}`}
                    style={[styles.itemRow, sel && styles.itemRowSel]}
                    onPress={() => { onChangeCountry(item); setOpen(false); setQ(''); }}
                  >
                    <Text style={styles.itemFlag}>{flagFor(item.code)}</Text>
                    <Text style={styles.itemName} numberOfLines={1}>{item.name}</Text>
                    <Text style={styles.itemDial}>{item.dial}</Text>
                  </Pressable>
                );
              }}
            />
          </SafeAreaView>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginBottom: spacing.md },
  label: {
    fontSize: typography.size.sm,
    fontWeight: typography.weight.medium,
    color: colors.onSurfaceSecondary,
    marginBottom: spacing.xs,
    marginLeft: spacing.xs,
  },
  row: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: colors.surfaceSecondary,
    borderColor: colors.border, borderWidth: 1,
    borderRadius: radius.md, height: 54,
    paddingLeft: spacing.md,
  },
  selector: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingRight: spacing.sm },
  flag: { fontSize: 22 },
  dial: { fontSize: typography.size.base, color: colors.onSurface, fontWeight: '600' },
  divider: { width: 1, height: 24, backgroundColor: colors.border, marginRight: spacing.md },
  input: { flex: 1, fontSize: typography.size.lg, color: colors.onSurface, paddingRight: spacing.md },
  errorText: { color: colors.error, fontSize: typography.size.sm, marginTop: spacing.xs, marginLeft: spacing.xs },
  modalBg: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg,
    paddingHorizontal: spacing.lg, paddingTop: spacing.md,
    maxHeight: '80%',
  },
  sheetHandle: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: colors.borderStrong, marginBottom: spacing.md },
  sheetTitle: { fontSize: typography.size.lg, fontWeight: '700', color: colors.onSurface, marginBottom: spacing.md },
  searchBar: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.sm,
    backgroundColor: colors.surfaceTertiary,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md, height: 44,
    marginBottom: spacing.md,
  },
  searchInput: { flex: 1, fontSize: typography.size.base, color: colors.onSurface },
  itemRow: {
    flexDirection: 'row', alignItems: 'center',
    paddingVertical: 12, paddingHorizontal: spacing.md,
    borderRadius: radius.md,
  },
  itemRowSel: { backgroundColor: colors.brandTertiary },
  itemFlag: { fontSize: 22, marginRight: spacing.md },
  itemName: { flex: 1, fontSize: typography.size.base, color: colors.onSurface, fontWeight: '600' },
  itemDial: { color: colors.muted, fontSize: typography.size.base, fontWeight: '600' },
});
