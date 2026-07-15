import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Stack, useRouter } from 'expo-router';
import { useAuth } from '@/src/context/AuthContext';
import { apiFetch } from '@/src/api/client';
import { colors, radius, spacing, typography } from '@/src/theme/tokens';

export default function DeleteAccount() {
  const router = useRouter();
  const { token, logout } = useAuth();
  const [busy, setBusy] = useState(false);

  const confirmDelete = () => {
    Alert.alert(
      'Delete account?',
      'This will permanently delete your account, jobs, listings, and messages. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            setBusy(true);
            try {
              await apiFetch('/users/me', { method: 'DELETE', token: token || undefined });
              await logout();
              router.replace('/(auth)/login' as any);
            } catch (e: any) {
              Alert.alert('Error', e?.message || 'Could not delete account. Please email support@luvio.it.');
            } finally {
              setBusy(false);
            }
          },
        },
      ],
    );
  };

  return (
    <View style={styles.root}>
      <Stack.Screen options={{ headerShown: false }} />
      <SafeAreaView edges={['top']} style={styles.headerWrap}>
        <View style={styles.header}>
          <Pressable style={styles.backBtn} onPress={() => router.back()} testID="delete-back">
            <Ionicons name="chevron-back" size={22} color={colors.onSurface} />
          </Pressable>
          <Text style={styles.headerTitle}>Delete Account</Text>
          <View style={{ width: 36 }} />
        </View>
      </SafeAreaView>
      <ScrollView contentContainerStyle={styles.body}>
        <View style={styles.warningCard}>
          <Ionicons name="warning" size={22} color={colors.error} />
          <Text style={styles.warningText}>
            Deleting your account permanently removes your profile, jobs, listings, messages, and reviews. This cannot be undone.
          </Text>
        </View>
        <Text style={styles.h2}>What happens when you delete?</Text>
        <Text style={styles.p}>{'\u2022 '}Your profile is removed within 24 hours.{'\n'}{'\u2022 '}Jobs and listings you posted are removed.{'\n'}{'\u2022 '}Messages you sent remain visible to the recipients unless they also delete.{'\n'}{'\u2022 '}Reviews you wrote remain in aggregate but attributed to a deleted user.{'\n'}{'\u2022 '}Backup data is kept for 30 days to allow account restoration on written request.
        </Text>
        <Text style={styles.h2}>Prefer to take a break?</Text>
        <Text style={styles.p}>
          You can also just log out from Profile → Log out. Your account will remain safe and you can return at any time.
        </Text>
        <Pressable style={[styles.deleteBtn, busy && { opacity: 0.6 }]} onPress={confirmDelete} disabled={busy} testID="delete-confirm">
          <Ionicons name="trash" size={16} color="#fff" />
          <Text style={styles.deleteBtnText}>{busy ? 'Deleting…' : 'Delete my account'}</Text>
        </Pressable>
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
  warningCard: {
    flexDirection: 'row', gap: 10, padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: '#FDECEA', borderWidth: 1, borderColor: '#F5C1BE',
    marginBottom: spacing.lg,
  },
  warningText: { flex: 1, color: '#7A2E2E', lineHeight: 20 },
  h2: { fontSize: typography.size.lg, fontWeight: '700', color: colors.onSurface, marginTop: spacing.md, marginBottom: 6 },
  p: { fontSize: typography.size.base, color: colors.onSurfaceSecondary, lineHeight: 22 },
  deleteBtn: {
    marginTop: spacing.xl,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
    backgroundColor: colors.error, paddingVertical: 14, borderRadius: radius.pill,
  },
  deleteBtnText: { color: '#fff', fontWeight: '800', fontSize: typography.size.base },
});
