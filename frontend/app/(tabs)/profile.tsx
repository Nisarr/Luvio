import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, TextInput, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useAuth } from '@/src/context/AuthContext';
import { apiFetch } from '@/src/api/client';
import { colors, radius, spacing, typography } from '@/src/theme/tokens';
import { Button } from '@/src/components/Button';

type Review = { rating: number; comment: string; reviewer_name: string; created_at: string };
type FullUser = any & { reviews?: Review[] };

export default function Profile() {
  const { user, token, logout, setUser } = useAuth();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(user?.name || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [city, setCity] = useState(user?.city || '');
  const [area, setArea] = useState(user?.area || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [skillsText, setSkillsText] = useState((user?.skills || []).join(', '));
  const [fullUser, setFullUser] = useState<FullUser | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    (async () => {
      if (!token || !user) return;
      try {
        const u = await apiFetch<FullUser>(`/users/${user.user_id}`, { token });
        setFullUser(u);
      } catch {}
    })();
  }, [token, user]);

  const save = async () => {
    setSaving(true);
    try {
      const skills = skillsText.split(',').map(s => s.trim()).filter(Boolean);
      const updated = await apiFetch<any>('/users/me', {
        method: 'PATCH', token: token || undefined,
        body: { name, bio, city, area, phone, skills },
      });
      setUser(updated);
      setEditing(false);
    } catch (e: any) {
      Alert.alert('Error', e.message || 'Could not save');
    } finally { setSaving(false); }
  };

  if (!user) return null;

  return (
    <View style={styles.root} testID="profile-screen">
      <SafeAreaView edges={['top']} style={styles.headerWrap}>
        <View style={styles.avatarWrap}>
          {user.avatar_url ? (
            <Image source={user.avatar_url} style={styles.avatar} />
          ) : (
            <View style={[styles.avatar, styles.avatarFallback]}>
              <Text style={styles.avatarText}>{user.name?.slice(0, 1).toUpperCase() || '?'}</Text>
            </View>
          )}
          <View style={{ marginLeft: spacing.md, flex: 1 }}>
            <Text style={styles.name}>{user.name}</Text>
            <Text style={styles.email}>{user.email}</Text>
            <View style={styles.ratingRow}>
              <Ionicons name="star" size={14} color={colors.warning} />
              <Text style={styles.ratingText}>
                {(fullUser?.rating_avg ?? user.rating_avg ?? 0).toFixed(1)} ({fullUser?.rating_count ?? user.rating_count ?? 0})
              </Text>
            </View>
          </View>
          <Pressable style={styles.editBtn} onPress={() => setEditing(v => !v)} testID="profile-edit-toggle">
            <Ionicons name={editing ? 'close' : 'create-outline'} size={20} color={colors.onSurface} />
          </Pressable>
        </View>
      </SafeAreaView>

      <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: 120 }}>
        {editing ? (
          <View>
            <Text style={styles.label}>Name</Text>
            <TextInput testID="profile-name-input" style={styles.input} value={name} onChangeText={setName} />
            <Text style={styles.label}>Bio</Text>
            <TextInput
              testID="profile-bio-input"
              style={[styles.input, { minHeight: 80, textAlignVertical: 'top' }]}
              value={bio} onChangeText={setBio} multiline
              placeholder="Tell us about yourself and your experience"
              placeholderTextColor={colors.muted}
            />
            <View style={{ flexDirection: 'row' }}>
              <View style={{ flex: 1, marginRight: spacing.sm }}>
                <Text style={styles.label}>City</Text>
                <TextInput testID="profile-city-input" style={styles.input} value={city} onChangeText={setCity} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.label}>Area</Text>
                <TextInput testID="profile-area-input" style={styles.input} value={area} onChangeText={setArea} />
              </View>
            </View>
            <Text style={styles.label}>Phone</Text>
            <TextInput testID="profile-phone-input" style={styles.input} value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
            <Text style={styles.label}>Skills (comma separated)</Text>
            <TextInput testID="profile-skills-input" style={styles.input} value={skillsText} onChangeText={setSkillsText} placeholder="cleaning, moving, gardening" placeholderTextColor={colors.muted} />
            <View style={{ height: spacing.md }} />
            <Button testID="profile-save" title="Save changes" onPress={save} loading={saving} />
          </View>
        ) : (
          <View>
            <View style={styles.card}>
              <Text style={styles.cardTitle}>About</Text>
              <Text style={styles.body}>{user.bio || 'No bio yet.'}</Text>
              <View style={styles.metaRow}>
                <Ionicons name="location-outline" size={14} color={colors.muted} />
                <Text style={styles.metaText}>{(user.area || '—')}{user.area && user.city ? ', ' : ''}{user.city || ''}</Text>
              </View>
              {user.phone ? (
                <View style={styles.metaRow}>
                  <Ionicons name="call-outline" size={14} color={colors.muted} />
                  <Text style={styles.metaText}>{user.phone}</Text>
                </View>
              ) : null}
            </View>

            <View style={styles.card}>
              <Text style={styles.cardTitle}>Skills</Text>
              <View style={styles.skillsWrap}>
                {(user.skills || []).length === 0 ? (
                  <Text style={styles.body}>Add skills so job posters can find you.</Text>
                ) : (
                  (user.skills || []).map(s => (
                    <View key={s} style={styles.skillPill}><Text style={styles.skillText}>{s}</Text></View>
                  ))
                )}
              </View>
            </View>

            <View style={styles.card}>
              <Text style={styles.cardTitle}>Reviews</Text>
              {(fullUser?.reviews || []).length === 0 ? (
                <Text style={styles.body}>No reviews yet.</Text>
              ) : (
                (fullUser?.reviews || []).map((r: Review, idx: number) => (
                  <View key={idx} style={styles.review}>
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

            <Pressable style={styles.logoutBtn} onPress={logout} testID="profile-logout">
              <Ionicons name="log-out-outline" size={18} color={colors.error} />
              <Text style={styles.logoutText}>Log out</Text>
            </Pressable>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.surface },
  headerWrap: {
    backgroundColor: colors.surfaceSecondary,
    borderBottomWidth: 1, borderBottomColor: colors.divider,
    paddingHorizontal: spacing.lg, paddingBottom: spacing.lg,
  },
  avatarWrap: { flexDirection: 'row', alignItems: 'center', paddingTop: spacing.md },
  avatar: { width: 72, height: 72, borderRadius: 36, backgroundColor: colors.brandTertiary },
  avatarFallback: { alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: colors.onBrandTertiary, fontWeight: '700', fontSize: 28 },
  name: { fontSize: typography.size.xl, fontWeight: '700', color: colors.onSurface },
  email: { fontSize: typography.size.sm, color: colors.onSurfaceTertiary, marginTop: 2 },
  ratingRow: { flexDirection: 'row', alignItems: 'center', marginTop: spacing.xs },
  ratingText: { color: colors.onSurfaceSecondary, marginLeft: 4, fontSize: typography.size.sm, fontWeight: '600' },
  editBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.surfaceTertiary, alignItems: 'center', justifyContent: 'center' },
  card: {
    backgroundColor: colors.surfaceSecondary, borderRadius: radius.lg, padding: spacing.lg,
    borderWidth: 1, borderColor: colors.border, marginBottom: spacing.md,
  },
  cardTitle: { fontSize: typography.size.lg, fontWeight: '700', color: colors.onSurface, marginBottom: spacing.sm },
  body: { fontSize: typography.size.base, color: colors.onSurfaceSecondary, lineHeight: 20 },
  metaRow: { flexDirection: 'row', alignItems: 'center', marginTop: spacing.sm, gap: 6 },
  metaText: { color: colors.onSurfaceSecondary, fontSize: typography.size.sm },
  skillsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  skillPill: {
    backgroundColor: colors.brandTertiary, borderRadius: radius.pill,
    paddingHorizontal: spacing.md, paddingVertical: 6,
  },
  skillText: { color: colors.onBrandTertiary, fontWeight: '600', fontSize: typography.size.sm },
  label: { fontSize: typography.size.sm, fontWeight: '600', color: colors.onSurfaceSecondary, marginBottom: 4, marginLeft: 4, marginTop: spacing.sm },
  input: {
    backgroundColor: colors.surfaceSecondary, borderColor: colors.border, borderWidth: 1,
    borderRadius: radius.md, paddingHorizontal: spacing.lg, paddingVertical: 12,
    fontSize: typography.size.base, color: colors.onSurface,
  },
  review: { paddingVertical: spacing.sm, borderTopWidth: 1, borderTopColor: colors.divider },
  reviewName: { color: colors.onSurfaceSecondary, fontSize: typography.size.sm, fontWeight: '600' },
  reviewComment: { color: colors.onSurfaceSecondary, fontSize: typography.size.sm, marginTop: 4 },
  logoutBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    paddingVertical: 14, borderRadius: radius.pill,
    borderWidth: 1, borderColor: colors.error, marginTop: spacing.md,
  },
  logoutText: { color: colors.error, fontWeight: '700' },
});
