import React from 'react';
import { Text, StyleSheet, Pressable, ActivityIndicator, View } from 'react-native';
import { colors, radius, spacing, typography } from '../theme/tokens';

type Props = {
  title: string;
  onPress?: () => void;
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost';
  size?: 'md' | 'lg';
  loading?: boolean;
  disabled?: boolean;
  icon?: React.ReactNode;
  testID?: string;
  fullWidth?: boolean;
};

export function Button({
  title, onPress, variant = 'primary', size = 'lg',
  loading, disabled, icon, testID, fullWidth = true,
}: Props) {
  const bg =
    variant === 'primary' ? colors.brandPrimary
    : variant === 'secondary' ? colors.brandSecondary
    : 'transparent';
  const fg =
    variant === 'primary' ? colors.onBrandPrimary
    : variant === 'secondary' ? colors.onBrandSecondary
    : variant === 'outline' ? colors.onSurface
    : colors.brandPrimary;
  const borderColor = variant === 'outline' ? colors.borderStrong : 'transparent';
  const height = size === 'lg' ? 54 : 44;

  return (
    <Pressable
      testID={testID}
      onPress={onPress}
      disabled={loading || disabled}
      style={({ pressed }) => [
        styles.base,
        {
          backgroundColor: bg,
          borderColor,
          borderWidth: variant === 'outline' ? 1 : 0,
          height,
          opacity: disabled ? 0.5 : pressed ? 0.85 : 1,
          alignSelf: fullWidth ? 'stretch' : 'flex-start',
          paddingHorizontal: fullWidth ? spacing.lg : spacing.xl,
        },
      ]}
    >
      {loading ? (
        <ActivityIndicator color={fg} />
      ) : (
        <View style={styles.row}>
          {icon}
          <Text style={[styles.label, { color: fg, marginLeft: icon ? spacing.sm : 0 }]}>{title}</Text>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  row: { flexDirection: 'row', alignItems: 'center' },
  label: {
    fontSize: typography.size.lg,
    fontWeight: typography.weight.semi,
  },
});
