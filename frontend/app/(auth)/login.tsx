import React, { useState } from 'react';
import { View, Text, StyleSheet, KeyboardAvoidingView, Platform, ScrollView, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Button } from '@/src/components/Button';
import { AppleSignInButton } from '@/src/components/AppleSignInButton';
import { TextField } from '@/src/components/TextField';
import { useAuth } from '@/src/context/AuthContext';
import { colors, radius, spacing, typography } from '@/src/theme/tokens';
import { useI18n } from '@/src/i18n';

const HERO = 'https://images.unsplash.com/photo-1603712725038-e9334ae8f39f?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjA1OTN8MHwxfHNlYXJjaHwxfHxob3VzZSUyMGNsZWFuaW5nJTIwc2VydmljZSUyMHBlcnNvbiUyMHdvcmtpbmd8ZW58MHx8fHwxNzgzOTY3NTg1fDA&ixlib=rb-4.1.0&q=85';

export default function Login() {
  const router = useRouter();
  const { login, loginGoogle } = useAuth();
  const { t } = useI18n();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async () => {
    if (!identifier.trim() || !password) { setError('Please enter your email/phone and password'); return; }
    setError(null); setLoading(true);
    try { await login(identifier.trim(), password); router.replace('/(tabs)/home'); }
    catch (e: any) { setError(e.message || 'Login failed'); }
    finally { setLoading(false); }
  };

  const handleGoogle = async () => {
    setError(null); setGoogleLoading(true);
    try { await loginGoogle(); router.replace('/(tabs)/home'); }
    catch (e: any) { setError(e.message || 'Google login failed'); }
    finally { setGoogleLoading(false); }
  };

  return (
    <View style={styles.root} testID="login-screen">
      <View style={styles.heroWrap}>
        <Image source={HERO} style={styles.hero} contentFit="cover" />
        <LinearGradient
          colors={["rgba(0,0,0,0)", "rgba(253,253,251,0.85)", colors.surface]}
          locations={[0, 0.7, 1]}
          style={styles.scrim}
        />
        <SafeAreaView edges={['top']} style={styles.brandRow}>
          <View style={styles.brandBadge}>
            <Image source={require('../../assets/brand/luvio-logo.png')} style={styles.brandBadgeImg} contentFit="contain" />
          </View>
          <Text style={styles.brandName}>Luvio</Text>
        </SafeAreaView>
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.formWrap}
      >
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: spacing.xxl }}>
          <Text style={styles.h1}>{t('auth.welcomeBack')}</Text>
          <Text style={styles.sub}>{t('brand.tagline')}</Text>

          <TextField
            testID="login-email-input"
            label={t('auth.emailOrPhone')}
            value={identifier}
            onChangeText={setIdentifier}
            keyboardType="email-address"
            autoCapitalize="none"
            placeholder={t('auth.emailOrPhonePlaceholder')}
          />
          <TextField
            testID="login-password-input"
            label={t('auth.password')}
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            placeholder={t('auth.passwordPlaceholder')}
          />
          <Pressable style={{ alignSelf: 'flex-end', marginTop: -4 }} onPress={() => router.push('/(auth)/forgot')} testID="login-forgot">
            <Text style={styles.forgotText}>{t('auth.forgotPassword')}</Text>
          </Pressable>
          {error ? <Text style={styles.errorText} testID="login-error">{error}</Text> : null}

          <View style={{ height: spacing.md }} />
          <Button testID="login-submit-button" title={t('auth.login')} onPress={handleLogin} loading={loading} />

          <View style={styles.divider}>
            <View style={styles.line} /><Text style={styles.orText}>{t('auth.or')}</Text><View style={styles.line} />
          </View>

          <Button
            testID="login-google-button"
            title={t('auth.continueWithGoogle')}
            variant="outline"
            onPress={handleGoogle}
            loading={googleLoading}
            icon={<Ionicons name="logo-google" size={18} color={colors.onSurface} />}
          />
          <AppleSignInButton />

          <Pressable style={styles.signupLink} onPress={() => router.push('/(auth)/signup')} testID="go-signup">
            <Text style={styles.signupText}>
              {t('auth.noAccount')}<Text style={{ color: colors.brandPrimary, fontWeight: '700' }}>{t('auth.signup')}</Text>
            </Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.surface },
  heroWrap: { height: 260, width: '100%', position: 'relative' },
  hero: { width: '100%', height: '100%' },
  scrim: { ...StyleSheet.absoluteFillObject },
  brandRow: {
    position: 'absolute', top: 0, left: 0, right: 0,
    paddingHorizontal: spacing.lg, flexDirection: 'row', alignItems: 'center',
  },
  brandBadge: {
    width: 40, height: 40, borderRadius: radius.md,
    backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center',
    marginRight: spacing.sm,
    shadowColor: '#000', shadowOpacity: 0.12, shadowRadius: 6, shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  brandBadgeImg: { width: 32, height: 32 },
  brandName: { fontSize: typography.size.lg, fontWeight: '700', color: colors.onSurface },
  formWrap: { flex: 1, paddingHorizontal: spacing.xl, marginTop: -20 },
  h1: {
    fontSize: typography.size.xxxl,
    fontWeight: '700', color: colors.onSurface, marginBottom: spacing.xs,
  },
  sub: {
    fontSize: typography.size.base, color: colors.onSurfaceTertiary,
    marginBottom: spacing.xl,
  },
  errorText: { color: colors.error, marginTop: spacing.xs, fontSize: typography.size.sm },
  divider: { flexDirection: 'row', alignItems: 'center', marginVertical: spacing.lg },
  line: { flex: 1, height: 1, backgroundColor: colors.border },
  orText: { marginHorizontal: spacing.md, color: colors.muted, fontSize: typography.size.sm },
  signupLink: { marginTop: spacing.lg, alignItems: 'center' },
  signupText: { color: colors.onSurfaceSecondary, fontSize: typography.size.base },
  forgotText: { color: colors.brandPrimary, fontSize: typography.size.sm, fontWeight: '600', marginBottom: spacing.sm },
});
