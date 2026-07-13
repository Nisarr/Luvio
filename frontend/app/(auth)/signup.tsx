import React, { useState } from 'react';
import { View, Text, StyleSheet, KeyboardAvoidingView, Platform, ScrollView, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Button } from '@/src/components/Button';
import { TextField } from '@/src/components/TextField';
import { useAuth } from '@/src/context/AuthContext';
import { colors, spacing, typography } from '@/src/theme/tokens';

export default function Signup() {
  const router = useRouter();
  const { signup } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    if (!name.trim() || !email.trim() || password.length < 6) {
      setError('Enter your name, valid email and a 6+ char password'); return;
    }
    setError(null); setLoading(true);
    try { await signup(email.trim().toLowerCase(), password, name.trim()); router.replace('/(tabs)/home'); }
    catch (e: any) { setError(e.message || 'Sign up failed'); }
    finally { setLoading(false); }
  };

  return (
    <SafeAreaView style={styles.root} testID="signup-screen">
      <View style={styles.headerRow}>
        <Pressable onPress={() => router.back()} testID="signup-back" hitSlop={12}>
          <Ionicons name="chevron-back" size={26} color={colors.onSurface} />
        </Pressable>
        <Text style={styles.headerTitle}>Create account</Text>
        <View style={{ width: 26 }} />
      </View>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ padding: spacing.xl }} keyboardShouldPersistTaps="handled">
          <Text style={styles.h1}>Join I&apos;mIn</Text>
          <Text style={styles.sub}>Post jobs or earn helping neighbors nearby.</Text>

          <TextField testID="signup-name-input" label="Full name" value={name} onChangeText={setName} placeholder="Alex Johnson" />
          <TextField
            testID="signup-email-input"
            label="Email" value={email} onChangeText={setEmail}
            keyboardType="email-address" autoCapitalize="none" placeholder="you@example.com"
          />
          <TextField
            testID="signup-password-input"
            label="Password" value={password} onChangeText={setPassword}
            secureTextEntry placeholder="Min 6 characters"
          />
          {error ? <Text style={styles.errorText} testID="signup-error">{error}</Text> : null}
          <View style={{ height: spacing.md }} />
          <Button testID="signup-submit-button" title="Create account" onPress={submit} loading={loading} />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.surface },
  headerRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: spacing.lg, paddingVertical: spacing.md,
  },
  headerTitle: { fontSize: typography.size.lg, fontWeight: '600', color: colors.onSurface },
  h1: { fontSize: typography.size.xxl, fontWeight: '700', color: colors.onSurface, marginBottom: spacing.xs },
  sub: { fontSize: typography.size.base, color: colors.onSurfaceTertiary, marginBottom: spacing.xl },
  errorText: { color: colors.error, marginTop: spacing.xs, fontSize: typography.size.sm },
});
