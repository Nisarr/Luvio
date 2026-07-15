import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, spacing, typography, shadows, categoryIcons } from '../theme/tokens';
import { formatDistanceToNow } from 'date-fns';
import { useCurrency } from '../hooks/useCurrency';
import { formatMoney } from '../utils/currency';

export type Job = {
  job_id: string;
  title: string;
  category: string;
  city: string;
  area: string;
  budget: number;
  currency?: string;
  hours: number;
  date_time: string;
  distance_km?: number | null;
  bid_count?: number;
  status?: string;
  poster_name?: string;
  created_at?: string;
  is_featured?: boolean;
  poster_is_premium?: boolean;
  poster_is_business?: boolean;
};

export function JobCard({ job, onPress, testID }: { job: Job; onPress?: () => void; testID?: string }) {
  const icon = categoryIcons[job.category] || 'grid-outline';
  const { format, currency } = useCurrency();
  const priceLabel = job.currency && job.currency !== currency.code
    ? formatMoney(job.budget, job.currency)
    : format(job.budget);
  let time = '';
  try { time = job.created_at ? formatDistanceToNow(new Date(job.created_at), { addSuffix: true }) : ''; } catch {}

  return (
    <Pressable onPress={onPress} testID={testID} style={({ pressed }) => [styles.card, pressed && { opacity: 0.9 }]}>
      {job.is_featured ? (
        <View style={styles.featuredRibbon}>
          <Ionicons name="star" size={11} color="#fff" />
          <Text style={styles.featuredRibbonText}>FEATURED</Text>
        </View>
      ) : null}
      <View style={styles.row}>
        <View style={styles.iconWrap}>
          <Ionicons name={icon as any} size={22} color={colors.onBrandTertiary} />
        </View>
        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, flexWrap: 'wrap' }}>
            <Text style={styles.title} numberOfLines={2}>{job.title}</Text>
            {job.poster_is_premium ? (
              <View style={styles.premBadge}>
                <Ionicons name="star" size={9} color="#fff" />
                <Text style={styles.premBadgeText}>PREM</Text>
              </View>
            ) : null}
            {job.poster_is_business ? (
              <View style={[styles.premBadge, { backgroundColor: colors.brandPrimary }]}>
                <Ionicons name="business" size={9} color="#fff" />
                <Text style={styles.premBadgeText}>BIZ</Text>
              </View>
            ) : null}
          </View>
          <View style={styles.metaRow}>
            <Ionicons name="location-outline" size={14} color={colors.muted} />
            <Text style={styles.meta} numberOfLines={1}>
              {job.area}{job.area && job.city ? ', ' : ''}{job.city}
              {job.distance_km != null ? ` · ${job.distance_km} km` : ''}
            </Text>
          </View>
          <View style={styles.metaRow}>
            <Ionicons name="time-outline" size={14} color={colors.muted} />
            <Text style={styles.meta}>{job.hours}h · {time}</Text>
          </View>
        </View>
        <View style={styles.priceCol}>
          <Text style={styles.price}>{priceLabel}</Text>
          {job.bid_count != null && (
            <View style={styles.bidPill}>
              <Ionicons name="pricetags-outline" size={11} color={colors.onBrandTertiary} />
              <Text style={styles.bidPillText}>{job.bid_count} bid{job.bid_count === 1 ? '' : 's'}</Text>
            </View>
          )}
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surfaceSecondary,
    borderRadius: radius.lg,
    padding: spacing.lg,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.soft,
  },
  row: { flexDirection: 'row', alignItems: 'flex-start' },
  iconWrap: {
    width: 44, height: 44, borderRadius: radius.md,
    backgroundColor: colors.brandTertiary,
    alignItems: 'center', justifyContent: 'center',
    marginRight: spacing.md,
  },
  title: {
    fontSize: typography.size.lg,
    fontWeight: typography.weight.semi,
    color: colors.onSurface,
    marginBottom: spacing.xs,
  },
  metaRow: { flexDirection: 'row', alignItems: 'center', marginTop: 2 },
  meta: { fontSize: typography.size.sm, color: colors.muted, marginLeft: 4, flexShrink: 1 },
  priceCol: { alignItems: 'flex-end', marginLeft: spacing.sm },
  price: {
    fontSize: typography.size.xl,
    fontWeight: typography.weight.bold,
    color: colors.brandPrimary,
  },
  bidPill: {
    marginTop: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.brandTertiary,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  bidPillText: {
    fontSize: 11,
    color: colors.onBrandTertiary,
    marginLeft: 4,
    fontWeight: typography.weight.semi,
  },
  featuredRibbon: {
    position: 'absolute', top: -1, right: -1,
    flexDirection: 'row', alignItems: 'center', gap: 3,
    backgroundColor: '#C69C1F',
    paddingHorizontal: 8, paddingVertical: 3,
    borderTopRightRadius: radius.md,
    borderBottomLeftRadius: radius.md,
    zIndex: 2,
  },
  featuredRibbonText: { color: '#fff', fontSize: 10, fontWeight: '800', letterSpacing: 0.4 },
  premBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 2,
    backgroundColor: '#C69C1F',
    paddingHorizontal: 5, paddingVertical: 1,
    borderRadius: 6,
  },
  premBadgeText: { color: '#fff', fontSize: 8, fontWeight: '800', letterSpacing: 0.5 },
});
