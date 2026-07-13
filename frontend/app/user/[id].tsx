import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { apiFetch } from '@/src/api/client';
import { useAuth } from '@/src/context/AuthContext';
import { colors, radius, spacing, typography } from '@/src/theme/tokens';

export default function UserProfile() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { token } = useAuth();
  const router = useRouter();
  const [u, setU] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      if (!token || !id) return;
      try {
        const data = await apiFetch<any>(`/users/${id}`, { token });
        setU(data);
      } catch {}
      setLoading(false);
    })();
  }, [token, id]);

  if (loading) return <View style={styles.center}><ActivityIndicator color={colors.brandPrimary} /></View>;
  if (!u) return <View style={styles.center}><Text>User not found</Text></View>;

  return (
    <View style={styles.root}>
      <SafeAreaView edges={['top']} style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={12}><Ionicons name="chevron-back" size={26} color={colors.onSurface} /></Pressable>
        <Text style={styles.headerTitle}>Profile</Text>
        <View style={{ width: 26 }} />
      </SafeAreaView>
      <ScrollView contentContainerStyle={{ padding: spacing.lg }}>
        <View style={styles.card}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            {u.avatar_url ? (
              <Image source={u.avatar_url} style={styles.avatar} />
            ) : (
              <View style={[styles.avatar, styles.avatarFallback]}>
                <Text style={{ color: colors.onBrandTertiary, fontWeight: '700', fontSize: 24 }}>{u.name?.slice(0, 1).toUpperCase()}</Text>
              </View>
            )}
            <View style={{ marginLeft: spacing.md, flex: 1 }}>
              <Text style={styles.name}>{u.name}</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
                <Ionicons name="star" size={14} color={colors.warning} />
                <Text style={styles.rating}>{(u.rating_avg || 0).toFixed(1)} ({u.rating_count || 0} reviews)</Text>
              </View>
              {u.city || u.area ? (
                <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
                  <Ionicons name="location-outline" size={14} color={colors.muted} />
                  <Text style={styles.loc}>{u.area}{u.area && u.city ? ', ' : ''}{u.city}</Text>
                </View>
              ) : null}
            </View>
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>About</Text>
          <Text style={styles.body}>{u.bio || 'No bio yet.'}</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Skills</Text>
          <View style={styles.skillsWrap}>
            {(u.skills || []).length === 0 ? (
              <Text style={styles.body}>No skills listed.</Text>
            ) : (
              (u.skills || []).map((s: string) => (
                <View key={s} style={styles.skillPill}><Text style={styles.skillText}>{s}</Text></View>
              ))
            )}
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Reviews</Text>
          {(u.reviews || []).length === 0 ? (
            <Text style={styles.body}>No reviews yet.</Text>
          ) : (
            (u.reviews || []).map((r: any, i: number) => (
              <View key={i} style={styles.review}>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  {[1, 2, 3, 4, 5].map(n => (
                    <Ionicons key={n} name={n <= r.rating ? 'star' : 'star-outline'} size={14} color={colors.warning} />
                  ))}
                  <Text style={styles.reviewName}> · {r.reviewer_name}</Text>
                </View>
                <Text style={styles.reviewComment}>{r.comment}</Text>
              </View>
            ))
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.surface },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: spacing.lg, paddingVertical: spacing.md,
    borderBottomWidth: 1, borderBottomColor: colors.divider,
  },
  headerTitle: { fontSize: typography.size.lg, fontWeight: '700' },
  card: {
    backgroundColor: colors.surfaceSecondary, borderRadius: radius.lg,
    padding: spacing.lg, borderWidth: 1, borderColor: colors.border, marginBottom: spacing.md,
  },
  cardTitle: { fontSize: typography.size.lg, fontWeight: '700', color: colors.onSurface, marginBottom: spacing.sm },
  avatar: { width: 72, height: 72, borderRadius: 36, backgroundColor: colors.brandTertiary },
  avatarFallback: { alignItems: 'center', justifyContent: 'center' },
  name: { fontSize: typography.size.xl, fontWeight: '700', color: colors.onSurface },
  rating: { color: colors.onSurfaceSecondary, marginLeft: 4, fontSize: typography.size.sm },
  loc: { color: colors.muted, marginLeft: 4, fontSize: typography.size.sm },
  body: { color: colors.onSurfaceSecondary, fontSize: typography.size.base, lineHeight: 20 },
  skillsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  skillPill: {
    backgroundColor: colors.brandTertiary, borderRadius: radius.pill,
    paddingHorizontal: spacing.md, paddingVertical: 6,
  },
  skillText: { color: colors.onBrandTertiary, fontWeight: '600', fontSize: typography.size.sm },
  review: { paddingVertical: spacing.sm, borderTopWidth: 1, borderTopColor: colors.divider },
  reviewName: { color: colors.onSurfaceSecondary, fontSize: typography.size.sm, fontWeight: '600' },
  reviewComment: { color: colors.onSurfaceSecondary, fontSize: typography.size.sm, marginTop: 4 },
});
