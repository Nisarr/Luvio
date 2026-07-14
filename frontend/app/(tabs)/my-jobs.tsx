import React, { useCallback, useState } from 'react';
import { View, Text, StyleSheet, FlatList, Pressable, ActivityIndicator, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, useFocusEffect } from 'expo-router';
import { apiFetch } from '@/src/api/client';
import { useAuth } from '@/src/context/AuthContext';
import { JobCard, Job } from '@/src/components/JobCard';
import { colors, radius, spacing, typography } from '@/src/theme/tokens';
import { useI18n } from '@/src/i18n';

type MineResp = { posted: Job[]; bidded: Job[]; my_bids: any[] };

export default function MyJobs() {
  const { token } = useAuth();
  const { t } = useI18n();
  const router = useRouter();
  const [tab, setTab] = useState<'posted' | 'bidded' | 'history'>('posted');
  const [data, setData] = useState<MineResp>({ posted: [], bidded: [], my_bids: [] });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    if (!token) return;
    try {
      const d = await apiFetch<MineResp>('/jobs/mine', { token });
      setData(d);
    } catch {}
  }, [token]);

  useFocusEffect(useCallback(() => {
    setLoading(true);
    load().finally(() => setLoading(false));
  }, [load]));

  const onRefresh = async () => { setRefreshing(true); await load(); setRefreshing(false); };
  const historyItems = [...data.posted, ...data.bidded].filter(j => j.status === 'completed');
  const list = tab === 'posted' ? data.posted.filter(j => j.status !== 'completed')
             : tab === 'bidded' ? data.bidded.filter(j => j.status !== 'completed')
             : historyItems;

  return (
    <View style={styles.root} testID="my-jobs-screen">
      <SafeAreaView edges={['top']} style={styles.header}>
        <Text style={styles.h1}>{t('myJobs.title')}</Text>
        <View style={styles.segment}>
          <Pressable
            testID="my-jobs-tab-posted"
            style={[styles.segItem, tab === 'posted' && styles.segActive]}
            onPress={() => setTab('posted')}
          >
            <Text style={[styles.segText, tab === 'posted' && styles.segTextActive]}>{t('myJobs.posted')}</Text>
          </Pressable>
          <Pressable
            testID="my-jobs-tab-bidded"
            style={[styles.segItem, tab === 'bidded' && styles.segActive]}
            onPress={() => setTab('bidded')}
          >
            <Text style={[styles.segText, tab === 'bidded' && styles.segTextActive]}>{t('myJobs.bidded')}</Text>
          </Pressable>
          <Pressable
            testID="my-jobs-tab-history"
            style={[styles.segItem, tab === 'history' && styles.segActive]}
            onPress={() => setTab('history')}
          >
            <Text style={[styles.segText, tab === 'history' && styles.segTextActive]}>{t('myJobs.history')}</Text>
          </Pressable>
        </View>
      </SafeAreaView>

      {loading ? (
        <View style={styles.loadWrap}><ActivityIndicator color={colors.brandPrimary} /></View>
      ) : (
        <FlatList
          data={list}
          keyExtractor={(j) => j.job_id}
          renderItem={({ item }) => (
            <View>
              <JobCard job={item} onPress={() => router.push(`/job/${item.job_id}`)} testID={`myjob-${item.job_id}`} />
              <View style={styles.statusPill}>
                <Ionicons
                  name={item.status === 'completed' ? 'checkmark-circle' : item.status === 'assigned' ? 'briefcase' : 'time'}
                  size={12}
                  color={item.status === 'completed' ? colors.success : item.status === 'assigned' ? colors.brandPrimary : colors.warning}
                />
                <Text style={styles.statusText}>{(item.status || 'open').toUpperCase()}</Text>
              </View>
            </View>
          )}
          contentContainerStyle={{ padding: spacing.lg, paddingBottom: 120 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          ListEmptyComponent={
            <View style={styles.empty} testID="my-jobs-empty">
              <Ionicons name={tab === 'posted' ? 'briefcase-outline' : tab === 'bidded' ? 'pricetags-outline' : 'archive-outline'} size={44} color={colors.muted} />
              <Text style={styles.emptyTitle}>
                {tab === 'posted' ? t('myJobs.emptyPosted') : tab === 'bidded' ? t('myJobs.emptyBidded') : t('myJobs.emptyHistory')}
              </Text>
              <Text style={styles.emptySub}>
                {tab === 'posted' ? t('myJobs.emptyPostedSub') : tab === 'bidded' ? t('myJobs.emptyBiddedSub') : t('myJobs.emptyHistorySub')}
              </Text>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.surface },
  header: {
    paddingHorizontal: spacing.lg, paddingBottom: spacing.md,
    borderBottomWidth: 1, borderBottomColor: colors.divider,
  },
  h1: { fontSize: typography.size.xxl, fontWeight: '700', color: colors.onSurface, marginTop: spacing.sm, marginBottom: spacing.md },
  segment: { flexDirection: 'row', backgroundColor: colors.surfaceTertiary, borderRadius: radius.pill, padding: 4 },
  segItem: { flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: radius.pill },
  segActive: { backgroundColor: colors.surfaceSecondary, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 4, elevation: 1 },
  segText: { color: colors.onSurfaceTertiary, fontWeight: '600', fontSize: typography.size.sm },
  segTextActive: { color: colors.onSurface },
  loadWrap: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  empty: { alignItems: 'center', paddingVertical: spacing.xxxl },
  emptyTitle: { fontSize: typography.size.lg, fontWeight: '700', color: colors.onSurface, marginTop: spacing.md },
  emptySub: { color: colors.muted, marginTop: spacing.xs, textAlign: 'center' },
  statusPill: {
    position: 'absolute', top: spacing.md, right: spacing.md,
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: colors.surfaceTertiary, borderRadius: radius.pill,
    paddingHorizontal: spacing.sm, paddingVertical: 4,
  },
  statusText: { marginLeft: 4, fontSize: 10, fontWeight: '700', color: colors.onSurfaceSecondary },
});
