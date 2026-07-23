import React, { useEffect, useState } from 'react';
import { Platform, Alert, View, StyleSheet } from 'react-native';
import * as AppleAuthentication from 'expo-apple-authentication';
import { useAuth } from '@/src/context/AuthContext';
import { useRouter } from 'expo-router';

/**
 * Native Sign in with Apple button.
 * - Renders only on iOS (App Store 5.1.1(v) requirement when other social login is present)
 * - No-op on Android / web
 * - Uses Apple's native button styling as required by Apple design guidelines
 */
export function AppleSignInButton({ style }: { style?: any }) {
  const { loginApple } = useAuth();
  const router = useRouter();
  const [available, setAvailable] = useState(false);

  useEffect(() => {
    if (Platform.OS !== 'ios') return;
    AppleAuthentication.isAvailableAsync().then(setAvailable).catch(() => setAvailable(false));
  }, []);

  if (Platform.OS !== 'ios' || !available) return null;

  const onPress = async () => {
    try {
      const credential = await AppleAuthentication.signInAsync({
        requestedScopes: [
          AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
          AppleAuthentication.AppleAuthenticationScope.EMAIL,
        ],
      });
      if (!credential.identityToken) {
        Alert.alert('Sign in with Apple', 'No identity token returned.');
        return;
      }
      const fullName = [credential.fullName?.givenName, credential.fullName?.familyName]
        .filter(Boolean).join(' ') || undefined;
      await loginApple({
        identity_token: credential.identityToken,
        full_name: fullName,
        email: credential.email || undefined,
      });
      router.replace('/(tabs)/home');
    } catch (e: any) {
      if (e?.code === 'ERR_REQUEST_CANCELED') return; // silent
      Alert.alert('Sign in with Apple failed', e?.message || 'Please try again.');
    }
  };

  return (
    <View style={[styles.wrap, style]}>
      <AppleAuthentication.AppleAuthenticationButton
        buttonType={AppleAuthentication.AppleAuthenticationButtonType.SIGN_IN}
        buttonStyle={AppleAuthentication.AppleAuthenticationButtonStyle.BLACK}
        cornerRadius={999}
        style={styles.button}
        onPress={onPress}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginTop: 12 },
  button: { width: '100%', height: 48 },
});
