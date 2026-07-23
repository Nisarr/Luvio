import React from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, spacing, typography } from '@/src/theme/tokens';

type Props = { children: React.ReactNode };
type State = { hasError: boolean; error?: Error };

/**
 * Root error boundary — catches React rendering errors and shows a friendly recovery UI
 * instead of a white/blank screen. Required for App Store submissions.
 */
export class RootErrorBoundary extends React.Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }
  componentDidCatch(error: Error, info: React.ErrorInfo) {
    // In production, send to a crash reporter here (Sentry etc.)
    console.error('[Luvio ErrorBoundary]', error, info?.componentStack);
  }
  reset = () => this.setState({ hasError: false, error: undefined });
  render() {
    if (!this.state.hasError) return this.props.children;
    return (
      <View style={styles.root} testID="root-error-boundary">
        <ScrollView contentContainerStyle={styles.content}>
          <View style={styles.iconWrap}>
            <Ionicons name="warning" size={40} color="#fff" />
          </View>
          <Text style={styles.title}>Something went wrong</Text>
          <Text style={styles.sub}>
            Luvio hit an unexpected error. You can try again — no data was lost.
          </Text>
          {__DEV__ && this.state.error ? (
            <Text style={styles.dev} numberOfLines={8}>
              {this.state.error.message}
            </Text>
          ) : null}
          <Pressable style={styles.btn} onPress={this.reset} testID="error-retry">
            <Ionicons name="refresh" size={16} color={colors.onBrandPrimary} />
            <Text style={styles.btnText}>Try again</Text>
          </Pressable>
          <Text style={styles.help}>
            Still stuck? Email support@luvio.it — we&apos;ll help right away.
          </Text>
        </ScrollView>
      </View>
    );
  }
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.surface },
  content: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl },
  iconWrap: {
    width: 72, height: 72, borderRadius: 36,
    backgroundColor: colors.error,
    alignItems: 'center', justifyContent: 'center',
    marginBottom: spacing.md,
  },
  title: { fontSize: typography.size.xxl, fontWeight: '800', color: colors.onSurface, textAlign: 'center' },
  sub: { fontSize: typography.size.base, color: colors.onSurfaceSecondary, marginTop: 8, textAlign: 'center', lineHeight: 22 },
  dev: {
    marginTop: spacing.md, padding: spacing.md,
    backgroundColor: colors.surfaceTertiary, borderRadius: radius.md,
    color: colors.onSurface, fontSize: 12, fontFamily: 'monospace',
  },
  btn: {
    marginTop: spacing.xl,
    flexDirection: 'row', alignItems: 'center', gap: 6,
    paddingHorizontal: 24, paddingVertical: 12, borderRadius: radius.pill,
    backgroundColor: colors.brandPrimary,
  },
  btnText: { color: colors.onBrandPrimary, fontWeight: '800', fontSize: typography.size.base },
  help: { color: colors.muted, marginTop: spacing.lg, fontSize: 12 },
});
