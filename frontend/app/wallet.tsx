import React, { useCallback, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, ActivityIndicator, Alert, TextInput, Modal, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Stack, useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '@/src/context/AuthContext';
import { apiFetch } from '@/src/api/client';
import { formatMoney, CURRENCIES } from '@/src/utils/currency';
import { colors, radius, spacing, typography } from '@/src/theme/tokens';

type Txn = {
  payment_id?: string; job_id?: string; amount: number; currency?: string;
  platform_fee?: number; worker_amount?: number;
  status: string; method: string; created_at: string;
  payer_id?: string; payee_id?: string;
};
type Wallet = {
  user_id: string;
  balances: Record<string, number>;
  total_earned: number;
  total_spent: number;
  transactions: Txn[];
};

export default function WalletScreen() {
  const router = useRouter();
  const { token, user } = useAuth();
  const [wallet, setWallet] = useState<Wallet | null>(null);
  const [loading, setLoading] = useState(true);
  const [withdrawOpen, setWithdrawOpen] = useState(false);
  const [withdrawCurrency, setWithdrawCurrency] = useState<string>('USD');
  const [withdrawAmount, setWithdrawAmount] = useState<string>('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!token) return;
    try {
      const w = await apiFetch<Wallet>('/wallet', { token });
      setWallet(w);
    } catch (e: any) {
      Alert.alert('Wallet error', e?.message || 'Could not load wallet');
    } finally { setLoading(false); }
  }, [token]);

  useFocusEffect(useCallback(() => { void load(); }, [load]));

  const submitWithdraw = async () => {
    const amt = parseFloat(withdrawAmount);
    if (!amt || amt <= 0) { Alert.alert('Invalid amount'); return; }
    setBusy(true);
    try {
      const res = await apiFetch<{ message: string }>('/wallet/withdraw', {
        method: 'POST', token: token || undefined,
        body: { amount: amt, currency: withdrawCurrency },
      });
      Alert.alert('Withdrawal requested', res.message || 'Our team will contact you.');
      setWithdrawOpen(false); setWithdrawAmount('');
      void load();
    } catch (e: any) {
      Alert.alert('Withdrawal failed', e?.message || 'Please try again.');
    } finally { setBusy(false); }
  };

  if (loading || !wallet) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.brandPrimary} size="large" />
      </View>
    );
  }

  const balanceEntries = Object.entries(wallet.balances || {}).filter(([, v]) => Math.abs(v) > 0.001);

  return (
    <View style={styles.root}>
      <Stack.Screen options={{ headerShown: false }} />
      <SafeAreaView edges={['top']} style={styles.headerWrap}>
        <View style={styles.header}>
          <Pressable style={styles.backBtn} onPress={() => router.back()} testID="wallet-back">
            <Ionicons name="chevron-back" size={22} color={colors.onSurface} />
          </Pressable>
          <Text style={styles.headerTitle}>Wallet</Text>
          <View style={{ width: 36 }} />
        </View>
      </SafeAreaView>
      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        {/* Big balance card */}
        <View style={styles.balanceCard}>
          <Text style={styles.balanceLabel}>Total earned</Text>
          <Text style={styles.balanceValue}>
            {formatMoney(wallet.total_earned || 0, user?.currency || 'USD')}
          </Text>
          {balanceEntries.length ? (
            <View style={styles.subBalRow}>
              {balanceEntries.map(([cur, amt]) => (
                <View key={cur} style={styles.subBal}>
                  <Text style={styles.subBalLabel}>{cur}</Text>
                  <Text style={styles.subBalValue}>{formatMoney(amt, cur)}</Text>
                </View>
              ))}
            </View>
          ) : (
            <Text style={styles.subBalEmpty}>No pending balance</Text>
          )}
          <View style={styles.actions}>
            <Pressable
              style={[styles.actionBtn, styles.withdrawBtn, balanceEntries.length === 0 && { opacity: 0.4 }]}
              onPress={() => balanceEntries.length ? setWithdrawOpen(true) : Alert.alert('No balance', 'You have nothing to withdraw yet.')}
              testID="wallet-withdraw"
            >
              <Ionicons name="cash-outline" size={18} color="#fff" />
              <Text style={styles.actionBtnText}>Withdraw</Text>
            </Pressable>
            <Pressable style={[styles.actionBtn, styles.upgradeBtn]} onPress={() => router.push('/premium' as any)} testID="wallet-premium">
              <Ionicons name="star" size={18} color="#fff" />
              <Text style={styles.actionBtnText}>Go Premium</Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.statsRow}>
          <View style={styles.stat}>
            <Text style={styles.statLabel}>Total spent</Text>
            <Text style={styles.statValue}>{formatMoney(wallet.total_spent || 0, user?.currency || 'USD')}</Text>
          </View>
          <View style={styles.stat}>
            <Text style={styles.statLabel}>Transactions</Text>
            <Text style={styles.statValue}>{(wallet.transactions || []).length}</Text>
          </View>
        </View>

        <Text style={styles.sectionTitle}>Recent transactions</Text>
        {(wallet.transactions || []).length === 0 ? (
          <View style={styles.empty}>
            <Ionicons name="receipt-outline" size={40} color={colors.muted} />
            <Text style={styles.emptyText}>No transactions yet</Text>
          </View>
        ) : (
          (wallet.transactions || []).map((t, i) => {
            const isEarn = t.payee_id === user?.user_id;
            const amt = isEarn ? (t.worker_amount ?? t.amount) : t.amount;
            const sign = isEarn ? '+' : '−';
            return (
              <View key={i} style={styles.txn} testID={`wallet-txn-${i}`}>
                <View style={[styles.txnIcon, { backgroundColor: isEarn ? '#DFF2E1' : '#FBE9E7' }]}>
                  <Ionicons
                    name={isEarn ? 'arrow-down-circle' : 'arrow-up-circle'}
                    size={18}
                    color={isEarn ? colors.success : colors.error}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.txnTitle}>{isEarn ? 'Earned from job' : (t.method === 'cash' ? 'Cash payment sent' : 'Payment sent')}</Text>
                  <Text style={styles.txnSub}>
                    {t.status.toUpperCase()} · {new Date(t.created_at).toLocaleDateString()}
                    {t.platform_fee != null ? ` · Luvio fee ${formatMoney(t.platform_fee, t.currency || 'USD')}` : ''}
                  </Text>
                </View>
                <Text style={[styles.txnAmount, { color: isEarn ? colors.success : colors.onSurface }]}>
                  {sign}{formatMoney(amt || 0, t.currency || 'USD')}
                </Text>
              </View>
            );
          })
        )}

        <Text style={styles.footNote}>
          🛡️ Payments are held securely in escrow until the customer confirms the job is complete.
        </Text>
      </ScrollView>

      {/* Withdraw modal */}
      <Modal visible={withdrawOpen} animationType="slide" transparent onRequestClose={() => setWithdrawOpen(false)}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.modalBg}>
          <View style={styles.modalCard}>
            <View style={styles.modalHead}>
              <Text style={styles.modalTitle}>Withdraw funds</Text>
              <Pressable onPress={() => setWithdrawOpen(false)}>
                <Ionicons name="close" size={22} color={colors.onSurface} />
              </Pressable>
            </View>
            <Text style={styles.modalLabel}>Currency</Text>
            <ScrollView horizontal style={{ marginBottom: spacing.sm }}>
              <View style={{ flexDirection: 'row', gap: 6 }}>
                {balanceEntries.map(([cur]) => (
                  <Pressable
                    key={cur}
                    style={[styles.chip, withdrawCurrency === cur && styles.chipSel]}
                    onPress={() => setWithdrawCurrency(cur)}
                    testID={`wd-cur-${cur}`}
                  >
                    <Text style={[styles.chipText, withdrawCurrency === cur && { color: '#fff' }]}>
                      {CURRENCIES[cur]?.symbol || cur} {cur}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </ScrollView>
            <Text style={styles.modalLabel}>Amount</Text>
            <TextInput
              style={styles.modalInput}
              value={withdrawAmount}
              onChangeText={setWithdrawAmount}
              placeholder="0.00"
              placeholderTextColor={colors.muted}
              keyboardType="decimal-pad"
              testID="wd-amount"
            />
            <Text style={styles.modalHint}>
              Available: {formatMoney(wallet.balances[withdrawCurrency] || 0, withdrawCurrency)}
            </Text>
            <Pressable
              style={[styles.submitBtn, busy && { opacity: 0.6 }]}
              onPress={submitWithdraw}
              disabled={busy}
              testID="wd-submit"
            >
              <Text style={styles.submitBtnText}>{busy ? 'Requesting…' : 'Request withdrawal'}</Text>
            </Pressable>
            <Text style={styles.modalNote}>
              Real bank payouts require Stripe Connect + KYC. Our team will contact you within 3 business days to complete this transfer.
            </Text>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.surface },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface },
  headerWrap: { backgroundColor: colors.surfaceSecondary, borderBottomWidth: 1, borderBottomColor: colors.divider },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: spacing.md, paddingVertical: spacing.sm,
  },
  backBtn: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surfaceTertiary },
  headerTitle: { fontSize: typography.size.lg, fontWeight: '700', color: colors.onSurface },
  body: { padding: spacing.lg, paddingBottom: 60 },
  balanceCard: {
    backgroundColor: '#20261F', borderRadius: radius.lg, padding: spacing.lg,
    marginBottom: spacing.md,
  },
  balanceLabel: { color: 'rgba(255,255,255,0.7)', fontSize: 12, fontWeight: '700', letterSpacing: 0.4 },
  balanceValue: { color: '#fff', fontSize: 34, fontWeight: '800', marginTop: 4 },
  subBalRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: spacing.sm },
  subBal: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.08)' },
  subBalLabel: { color: 'rgba(255,255,255,0.5)', fontSize: 10, fontWeight: '800' },
  subBalValue: { color: '#fff', fontSize: 14, fontWeight: '700' },
  subBalEmpty: { color: 'rgba(255,255,255,0.5)', fontSize: 13, marginTop: 6 },
  actions: { flexDirection: 'row', gap: 8, marginTop: spacing.md },
  actionBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
    paddingVertical: 12, borderRadius: radius.pill,
  },
  withdrawBtn: { backgroundColor: colors.brandPrimary },
  upgradeBtn: { backgroundColor: '#C69C1F' },
  actionBtnText: { color: '#fff', fontWeight: '800', fontSize: 13 },
  statsRow: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.md },
  stat: { flex: 1, backgroundColor: colors.surfaceSecondary, padding: spacing.md, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border },
  statLabel: { color: colors.muted, fontSize: 12, fontWeight: '700' },
  statValue: { color: colors.onSurface, fontSize: typography.size.lg, fontWeight: '800', marginTop: 4 },
  sectionTitle: { fontSize: typography.size.lg, fontWeight: '700', color: colors.onSurface, marginTop: spacing.md, marginBottom: 8 },
  txn: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    paddingHorizontal: spacing.md, paddingVertical: spacing.sm,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceSecondary,
    borderWidth: 1, borderColor: colors.border,
    marginBottom: 6,
  },
  txnIcon: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  txnTitle: { fontSize: typography.size.base, fontWeight: '700', color: colors.onSurface },
  txnSub: { fontSize: 11, color: colors.muted, marginTop: 2 },
  txnAmount: { fontSize: typography.size.base, fontWeight: '800' },
  empty: { alignItems: 'center', paddingVertical: 40 },
  emptyText: { color: colors.muted, marginTop: 6 },
  footNote: { color: colors.muted, fontSize: 12, marginTop: spacing.lg, lineHeight: 18, textAlign: 'center' },
  modalBg: { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)', justifyContent: 'flex-end' },
  modalCard: { backgroundColor: colors.surface, padding: spacing.lg, borderTopLeftRadius: 24, borderTopRightRadius: 24 },
  modalHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.md },
  modalTitle: { fontSize: typography.size.xl, fontWeight: '800', color: colors.onSurface },
  modalLabel: { color: colors.onSurfaceSecondary, fontSize: 12, fontWeight: '700', marginBottom: 6, marginTop: 8 },
  chip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: radius.pill, backgroundColor: colors.surfaceTertiary, borderWidth: 1, borderColor: colors.border },
  chipSel: { backgroundColor: colors.brandPrimary, borderColor: colors.brandPrimary },
  chipText: { color: colors.onSurfaceSecondary, fontWeight: '700', fontSize: 13 },
  modalInput: { borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, paddingHorizontal: 12, paddingVertical: 10, fontSize: typography.size.lg, color: colors.onSurface },
  modalHint: { color: colors.muted, fontSize: 12, marginTop: 6 },
  submitBtn: { marginTop: spacing.md, backgroundColor: colors.brandPrimary, borderRadius: radius.pill, paddingVertical: 12, alignItems: 'center' },
  submitBtnText: { color: colors.onBrandPrimary, fontWeight: '800', fontSize: typography.size.base },
  modalNote: { color: colors.muted, fontSize: 11, marginTop: spacing.sm, lineHeight: 16 },
});
