import React, { useState } from 'react';
import { View, Text, StyleSheet, KeyboardAvoidingView, Platform, ScrollView, Pressable, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import * as Localization from 'expo-localization';
import { useRouter } from 'expo-router';
import { Button } from '@/src/components/Button';
import { AppleSignInButton } from '@/src/components/AppleSignInButton';
import { TextField } from '@/src/components/TextField';
import { PhoneField } from '@/src/components/PhoneField';
import { defaultCountry, Country } from '@/src/data/countries';
import { useAuth } from '@/src/context/AuthContext';
import { apiFetch } from '@/src/api/client';
import { colors, radius, spacing, typography } from '@/src/theme/tokens';

type AccountType = 'customer' | 'worker' | 'seller' | 'both';

const ACCOUNT_TYPES: { key: AccountType; label: string; sub: string; icon: string }[] = [
  { key: 'both', label: 'All-in-one', sub: 'Post jobs, work, and sell items', icon: 'people' },
  { key: 'customer', label: 'Customer', sub: 'I need help with jobs', icon: 'briefcase' },
  { key: 'worker', label: 'Worker', sub: 'I want to earn from local jobs', icon: 'hammer' },
  { key: 'seller', label: 'Seller', sub: 'I want to sell / give away items', icon: 'storefront' },
];

export default function Signup() {
  const router = useRouter();
  const { signup } = useAuth();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  // step 1
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const initialRegion = (() => {
    try { return Localization.getLocales?.()[0]?.regionCode || ''; } catch { return ''; }
  })();
  const [country, setCountry] = useState<Country>(defaultCountry(initialRegion));
  const [phoneLocal, setPhoneLocal] = useState(''); // digits only, without country code
  const [password, setPassword] = useState('');
  const [accountType, setAccountType] = useState<AccountType>('both');
  // step 2
  const [code, setCode] = useState('');
  const [devCode, setDevCode] = useState<string | null>(null);
  // shared
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resending, setResending] = useState(false);

  const fullPhone = `${country.dial}${phoneLocal.replace(/\D/g, '')}`;
  const validPhone = phoneLocal.replace(/\D/g, '').length >= 4;

  const sendOtp = async (silent = false) => {
    if (!validPhone) { setError('Enter a valid phone number'); return false; }
    if (!silent) setLoading(true); else setResending(true);
    setError(null);
    try {
      const res = await apiFetch<{ sent: boolean; dev_code?: string }>('/auth/otp/send', {
        method: 'POST', body: { phone: fullPhone, purpose: 'signup' },
      });
      if (res.dev_code) setDevCode(res.dev_code);
      return true;
    } catch (e: any) {
      setError(e.message || 'Could not send code'); return false;
    } finally {
      if (!silent) setLoading(false); else setResending(false);
    }
  };

  const nextFromStep1 = async () => {
    setError(null);
    if (!name.trim() || !email.trim() || password.length < 6) {
      setError('Enter your name, valid email and a 6+ char password'); return;
    }
    if (!validPhone) { setError('Enter a valid phone number'); return; }
    const ok = await sendOtp();
    if (ok) setStep(2);
  };

  const verifyAndSignup = async () => {
    if (code.length < 4) { setError('Enter the 6-digit code'); return; }
    setError(null); setLoading(true);
    try {
      await apiFetch('/auth/otp/verify', {
        method: 'POST', body: { phone: fullPhone, code: code.trim(), purpose: 'signup' },
      });
      await signup({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        phone: fullPhone,
        password,
        account_type: accountType,
      });
      router.replace('/(tabs)/home');
    } catch (e: any) {
      setError(e.message || 'Sign up failed');
    } finally { setLoading(false); }
  };

  return (
    <SafeAreaView style={styles.root} testID="signup-screen">
      <View style={styles.headerRow}>
        <Pressable onPress={() => (step === 1 ? router.back() : setStep((step - 1) as any))} testID="signup-back" hitSlop={12}>
          <Ionicons name="chevron-back" size={26} color={colors.onSurface} />
        </Pressable>
        <Text style={styles.headerTitle}>Create account</Text>
        <View style={{ width: 26 }} />
      </View>
      <View style={styles.stepRow}>
        {[1, 2].map(n => (
          <View key={n} style={[styles.stepDot, step >= n && styles.stepDotActive]}>
            <Text style={[styles.stepDotText, step >= n && { color: colors.onBrandPrimary }]}>{n}</Text>
          </View>
        ))}
      </View>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ padding: spacing.xl }} keyboardShouldPersistTaps="handled">
          {step === 1 ? (
            <>
              <View style={styles.logoWrap}>
                <Image source={require('../../assets/brand/luvio-logo.png')} style={styles.logo} contentFit="contain" />
              </View>
              <Text style={styles.h1}>Join Luvio</Text>
              <Text style={styles.sub}>We&apos;ll verify your phone with a one-time code.</Text>

              <TextField testID="signup-name-input" label="Full name" value={name} onChangeText={setName} placeholder="Alex Johnson" />
              <TextField
                testID="signup-email-input"
                label="Email" value={email} onChangeText={setEmail}
                keyboardType="email-address" autoCapitalize="none" placeholder="you@example.com"
              />
              <PhoneField
                testID="signup-phone-input"
                label="Phone number"
                country={country}
                onChangeCountry={setCountry}
                number={phoneLocal}
                onChangeNumber={setPhoneLocal}
                placeholder="123 456 7890"
              />
              <TextField
                testID="signup-password-input"
                label="Password" value={password} onChangeText={setPassword}
                secureTextEntry placeholder="Min 6 characters"
              />

              <Text style={styles.section}>I want to use Luvio as</Text>
              <View style={{ gap: spacing.sm }}>
                {ACCOUNT_TYPES.map(a => {
                  const sel = accountType === a.key;
                  return (
                    <Pressable
                      key={a.key}
                      testID={`signup-role-${a.key}`}
                      style={[styles.roleRow, sel && styles.roleRowSel]}
                      onPress={() => setAccountType(a.key)}
                    >
                      <View style={[styles.roleIcon, sel && { backgroundColor: colors.onBrandPrimary }]}>
                        <Ionicons name={a.icon as any} size={18} color={sel ? colors.brandPrimary : colors.onBrandTertiary} />
                      </View>
                      <View style={{ flex: 1, marginLeft: spacing.md }}>
                        <Text style={[styles.roleTitle, sel && { color: colors.onBrandPrimary }]}>{a.label}</Text>
                        <Text style={[styles.roleSub, sel && { color: 'rgba(255,255,255,0.85)' }]}>{a.sub}</Text>
                      </View>
                      <Ionicons name={sel ? 'checkmark-circle' : 'ellipse-outline'} size={22} color={sel ? colors.onBrandPrimary : colors.muted} />
                    </Pressable>
                  );
                })}
              </View>

              {error ? <Text style={styles.errorText} testID="signup-error">{error}</Text> : null}
              <View style={{ height: spacing.md }} />
              <Button testID="signup-continue-button" title="Send verification code" onPress={nextFromStep1} loading={loading} />
              <AppleSignInButton />
            </>
          ) : (
            <>
              <Text style={styles.h1}>Verify your phone</Text>
              <Text style={styles.sub}>Enter the 6-digit code we sent to {fullPhone}</Text>

              {devCode ? (
                <View style={styles.devHint}>
                  <Ionicons name="information-circle-outline" size={16} color={colors.onBrandTertiary} />
                  <Text style={styles.devHintText}>DEV mode: your code is <Text style={{ fontWeight: '800' }}>{devCode}</Text></Text>
                </View>
              ) : null}

              <TextField
                testID="signup-otp-input"
                label="Verification code"
                value={code}
                onChangeText={setCode}
                keyboardType="number-pad"
                placeholder="123456"
                maxLength={6}
              />

              <Pressable onPress={() => sendOtp(true)} disabled={resending} testID="signup-resend">
                <Text style={styles.resendText}>
                  {resending ? 'Resending…' : 'Didn\u2019t get a code? Resend'}
                </Text>
              </Pressable>

              {error ? <Text style={styles.errorText} testID="signup-otp-error">{error}</Text> : null}
              <View style={{ height: spacing.md }} />
              <Button testID="signup-submit-button" title="Verify & create account" onPress={verifyAndSignup} loading={loading} />
            </>
          )}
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
  stepRow: { flexDirection: 'row', justifyContent: 'center', gap: spacing.sm, marginBottom: spacing.sm },
  stepDot: {
    width: 28, height: 28, borderRadius: 14,
    backgroundColor: colors.surfaceTertiary,
    alignItems: 'center', justifyContent: 'center',
  },
  stepDotActive: { backgroundColor: colors.brandPrimary },
  stepDotText: { fontWeight: '700', color: colors.muted },
  h1: { fontSize: typography.size.xxl, fontWeight: '700', color: colors.onSurface, marginBottom: spacing.xs },
  logoWrap: { alignItems: 'center', marginBottom: spacing.md },
  logo: { width: 110, height: 90 },
  sub: { fontSize: typography.size.base, color: colors.onSurfaceTertiary, marginBottom: spacing.xl },
  section: { fontSize: typography.size.sm, fontWeight: '600', color: colors.onSurfaceSecondary, marginTop: spacing.md, marginBottom: spacing.sm },
  errorText: { color: colors.error, marginTop: spacing.xs, fontSize: typography.size.sm },
  roleRow: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: colors.surfaceSecondary,
    borderWidth: 1.5, borderColor: colors.border,
    borderRadius: radius.md, padding: spacing.md,
  },
  roleRowSel: { backgroundColor: colors.brandPrimary, borderColor: colors.brandPrimary },
  roleIcon: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: colors.brandTertiary,
    alignItems: 'center', justifyContent: 'center',
  },
  roleTitle: { fontSize: typography.size.base, fontWeight: '700', color: colors.onSurface },
  roleSub: { fontSize: typography.size.sm, color: colors.onSurfaceTertiary, marginTop: 2 },
  devHint: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: colors.brandTertiary, borderRadius: radius.md,
    padding: spacing.sm, marginBottom: spacing.md,
  },
  devHintText: { color: colors.onBrandTertiary, fontSize: typography.size.sm, flexShrink: 1 },
  resendText: { color: colors.brandPrimary, fontWeight: '600', fontSize: typography.size.sm, marginTop: spacing.sm },
});
