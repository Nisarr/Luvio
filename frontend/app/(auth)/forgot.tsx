import React, { useState } from 'react';
import { View, Text, StyleSheet, KeyboardAvoidingView, Platform, ScrollView, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Localization from 'expo-localization';
import { useRouter } from 'expo-router';
import { Button } from '@/src/components/Button';
import { TextField } from '@/src/components/TextField';
import { PhoneField } from '@/src/components/PhoneField';
import { defaultCountry, Country } from '@/src/data/countries';
import { apiFetch } from '@/src/api/client';
import { colors, radius, spacing, typography } from '@/src/theme/tokens';

export default function ForgotPassword() {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const initialRegion = (() => { try { return Localization.getLocales?.()[0]?.regionCode || ''; } catch { return ''; } })();
  const [country, setCountry] = useState<Country>(defaultCountry(initialRegion));
  const [phoneLocal, setPhoneLocal] = useState('');
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [devCode, setDevCode] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fullPhone = `${country.dial}${phoneLocal.replace(/\D/g, '')}`;

  const sendCode = async () => {
    if (phoneLocal.replace(/\D/g, '').length < 4) { setError('Enter a valid phone'); return; }
    setError(null); setLoading(true);
    try {
      const res = await apiFetch<{ dev_code?: string }>('/auth/otp/send', {
        method: 'POST', body: { phone: fullPhone, purpose: 'reset' },
      });
      if (res.dev_code) setDevCode(res.dev_code);
      setStep(2);
    } catch (e: any) { setError(e.message || 'Could not send code'); }
    finally { setLoading(false); }
  };

  const reset = async () => {
    if (code.length < 4 || newPassword.length < 6) { setError('Enter the code and a 6+ char new password'); return; }
    setError(null); setLoading(true);
    try {
      await apiFetch('/auth/password/reset', {
        method: 'POST',
        body: { phone: fullPhone, code: code.trim(), new_password: newPassword },
      });
      setStep(3);
    } catch (e: any) { setError(e.message || 'Could not reset password'); }
    finally { setLoading(false); }
  };

  return (
    <SafeAreaView style={styles.root} testID="forgot-screen">
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={12} testID="forgot-back">
          <Ionicons name="chevron-back" size={26} color={colors.onSurface} />
        </Pressable>
        <Text style={styles.headerTitle}>Reset password</Text>
        <View style={{ width: 26 }} />
      </View>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ padding: spacing.xl }} keyboardShouldPersistTaps="handled">
          {step === 1 && (
            <>
              <Text style={styles.h1}>Forgot your password?</Text>
              <Text style={styles.sub}>Enter the phone number linked to your account.</Text>
              <PhoneField
                testID="forgot-phone"
                label="Phone number"
                country={country}
                onChangeCountry={setCountry}
                number={phoneLocal}
                onChangeNumber={setPhoneLocal}
                placeholder="123 456 7890"
              />
              {error ? <Text style={styles.error}>{error}</Text> : null}
              <View style={{ height: spacing.md }} />
              <Button testID="forgot-send" title="Send reset code" onPress={sendCode} loading={loading} />
            </>
          )}
          {step === 2 && (
            <>
              <Text style={styles.h1}>Enter the code</Text>
              <Text style={styles.sub}>We sent a 6-digit code to {fullPhone}</Text>
              {devCode && (
                <View style={styles.devHint}>
                  <Ionicons name="information-circle-outline" size={16} color={colors.onBrandTertiary} />
                  <Text style={styles.devHintText}>DEV mode: code is <Text style={{ fontWeight: '800' }}>{devCode}</Text></Text>
                </View>
              )}
              <TextField testID="forgot-otp" label="Verification code" value={code} onChangeText={setCode} keyboardType="number-pad" maxLength={6} placeholder="123456" />
              <TextField testID="forgot-new-password" label="New password" value={newPassword} onChangeText={setNewPassword} secureTextEntry placeholder="Min 6 characters" />
              {error ? <Text style={styles.error}>{error}</Text> : null}
              <View style={{ height: spacing.md }} />
              <Button testID="forgot-submit" title="Reset password" onPress={reset} loading={loading} />
            </>
          )}
          {step === 3 && (
            <View style={{ alignItems: 'center', marginTop: spacing.xxxl }}>
              <Ionicons name="checkmark-circle" size={72} color={colors.success} />
              <Text style={styles.h1}>Password updated</Text>
              <Text style={styles.sub}>You can now log in with your new password.</Text>
              <View style={{ width: '100%', marginTop: spacing.xl }}>
                <Button testID="forgot-goto-login" title="Back to login" onPress={() => router.replace('/(auth)/login')} />
              </View>
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.surface },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: spacing.lg, paddingVertical: spacing.md,
  },
  headerTitle: { fontSize: typography.size.lg, fontWeight: '600' },
  h1: { fontSize: typography.size.xxl, fontWeight: '700', color: colors.onSurface, marginBottom: spacing.xs, textAlign: 'left' },
  sub: { fontSize: typography.size.base, color: colors.onSurfaceTertiary, marginBottom: spacing.xl },
  error: { color: colors.error, marginTop: spacing.xs, fontSize: typography.size.sm },
  devHint: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: colors.brandTertiary, borderRadius: radius.md,
    padding: spacing.sm, marginBottom: spacing.md,
  },
  devHintText: { color: colors.onBrandTertiary, fontSize: typography.size.sm, flexShrink: 1 },
});
