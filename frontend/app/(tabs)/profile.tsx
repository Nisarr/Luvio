import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, TextInput, Alert, Modal } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { useAuth } from '@/src/context/AuthContext';
import { apiFetch } from '@/src/api/client';
import { colors, radius, spacing, typography } from '@/src/theme/tokens';
import { Button } from '@/src/components/Button';
import { useI18n, LANGUAGES } from '@/src/i18n';
import { pickImage } from '@/src/api/images';
import { COUNTRIES, findCountry } from '@/src/data/countryList';
import { CURRENCIES, currencyForCountry, currencyOptions } from '@/src/utils/currency';

type Review = { rating: number; comment: string; reviewer_name: string; created_at: string };
type FullUser = any & { reviews?: Review[] };

export default function Profile() {
  const { user, token, logout, setUser } = useAuth();
  const router = useRouter();
  const { t, lang } = useI18n();
  const currentLang = LANGUAGES.find(l => l.code === lang);
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(user?.name || '');
  const [username, setUsername] = useState(user?.username || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [city, setCity] = useState(user?.city || '');
  const [area, setArea] = useState(user?.area || '');
  const [country, setCountry] = useState(user?.country || '');
  const [countryCode, setCountryCode] = useState<string>(user?.country_code || '');
  const [currency, setCurrency] = useState<string>(user?.currency || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [skillsText, setSkillsText] = useState((user?.skills || []).join(', '));
  const [fullUser, setFullUser] = useState<FullUser | null>(null);
  const [saving, setSaving] = useState(false);
  const [accountType, setAccountType] = useState<string>(user?.account_type || 'both');
  const [otpModal, setOtpModal] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [devCode, setDevCode] = useState<string | null>(null);
  const [otpBusy, setOtpBusy] = useState(false);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [countryPickerOpen, setCountryPickerOpen] = useState(false);
  const [currencyPickerOpen, setCurrencyPickerOpen] = useState(false);

  const changePhoto = async () => {
    const img = await pickImage();
    if (!img) return;
    setPhotoBusy(true);
    try {
      const updated = await apiFetch<any>('/users/me', {
        method: 'PATCH', token: token || undefined,
        body: { avatar_url: img },
      });
      setUser(updated);
    } catch (e: any) {
      Alert.alert('Error', e.message || 'Could not upload photo');
    } finally { setPhotoBusy(false); }
  };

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
      const body: any = { name, bio, city, area, phone, skills, account_type: accountType };
      if (username) body.username = username;
      if (country) body.country = country;
      if (countryCode) body.country_code = countryCode;
      if (currency) body.currency = currency;
      const updated = await apiFetch<any>('/users/me', {
        method: 'PATCH', token: token || undefined,
        body,
      });
      setUser(updated);
      setEditing(false);
    } catch (e: any) {
      Alert.alert('Error', e.message || 'Could not save');
    } finally { setSaving(false); }
  };

  const sendPhoneOtp = async () => {
    if (!user?.phone) { Alert.alert('Add phone', 'Save a phone number first.'); return; }
    setOtpBusy(true);
    try {
      const res = await apiFetch<{ dev_code?: string }>('/auth/otp/send', {
        method: 'POST', token: token || undefined,
        body: { phone: user.phone, purpose: 'verify' },
      });
      setDevCode(res.dev_code || null);
      setOtpModal(true);
    } catch (e: any) { Alert.alert('Error', e.message); }
    finally { setOtpBusy(false); }
  };

  const verifyPhoneOtp = async () => {
    if (!user?.phone || otpCode.length < 4) return;
    setOtpBusy(true);
    try {
      const res = await apiFetch<any>('/users/me/verify-phone', {
        method: 'POST', token: token || undefined,
        body: { phone: user.phone, code: otpCode.trim(), purpose: 'verify' },
      });
      if (res.phone_verified) {
        setUser({ ...user, phone_verified: true } as any);
        setOtpModal(false); setOtpCode(''); setDevCode(null);
        Alert.alert('Verified', 'Your phone number is now verified.');
      }
    } catch (e: any) { Alert.alert('Error', e.message); }
    finally { setOtpBusy(false); }
  };

  if (!user) return null;

  return (
    <View style={styles.root} testID="profile-screen">
      <SafeAreaView edges={['top']} style={styles.headerWrap}>
        <View style={styles.avatarWrap}>
          <Pressable onPress={changePhoto} testID="profile-change-photo" style={styles.avatarPress}>
            {user.avatar_url ? (
              <Image source={user.avatar_url} style={styles.avatar} />
            ) : (
              <View style={[styles.avatar, styles.avatarFallback]}>
                <Text style={styles.avatarText}>{user.name?.slice(0, 1).toUpperCase() || '?'}</Text>
              </View>
            )}
            <View style={styles.cameraBadge}>
              {photoBusy ? (
                <Ionicons name="hourglass-outline" size={13} color="#fff" />
              ) : (
                <Ionicons name="camera" size={13} color="#fff" />
              )}
            </View>
          </Pressable>
          <View style={{ marginLeft: spacing.md, flex: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
              <Text style={styles.name}>{user.name}</Text>
            </View>
            {user.username ? (
              <Text style={styles.username}>@{user.username}</Text>
            ) : null}
            <Text style={styles.email}>{user.email}</Text>
            {user.phone ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 }}>
                <Ionicons name="call-outline" size={12} color={colors.muted} />
                <Text style={styles.email}>{user.phone}</Text>
                {!user.phone_verified && (
                  <Pressable onPress={sendPhoneOtp} testID="profile-verify-phone">
                    <Text style={styles.verifyLink}>{otpBusy ? 'Sending…' : 'Verify'}</Text>
                  </Pressable>
                )}
              </View>
            ) : null}
            <View style={styles.ratingRow}>
              <Ionicons name="star" size={14} color={colors.warning} />
              <Text style={styles.ratingText}>
                {(fullUser?.rating_avg ?? user.rating_avg ?? 0).toFixed(1)} ({fullUser?.rating_count ?? user.rating_count ?? 0})
              </Text>
              <View style={styles.roleBadge}><Text style={styles.roleBadgeText}>{(user.account_type || 'both').toUpperCase()}</Text></View>
            </View>
          </View>
          <Pressable style={styles.editBtn} onPress={() => setEditing(v => !v)} testID="profile-edit-toggle">
            <Ionicons name={editing ? 'close' : 'create-outline'} size={20} color={colors.onSurface} />
          </Pressable>
        </View>

        {/* Trust badges row */}
        <View style={styles.trustRow}>
          <View style={[styles.trustPill, user.phone_verified && styles.trustPillActive]}>
            <Ionicons name={user.phone_verified ? 'shield-checkmark' : 'shield-outline'} size={12} color={user.phone_verified ? '#fff' : colors.muted} />
            <Text style={[styles.trustText, user.phone_verified && { color: '#fff' }]}>
              {user.phone_verified ? 'Phone verified' : 'Verify phone'}
            </Text>
          </View>
          <View style={[styles.trustPill, user.email_verified && styles.trustPillActive]}>
            <Ionicons name={user.email_verified ? 'mail-open' : 'mail-outline'} size={12} color={user.email_verified ? '#fff' : colors.muted} />
            <Text style={[styles.trustText, user.email_verified && { color: '#fff' }]}>
              {user.email_verified ? 'Email verified' : 'Verify email'}
            </Text>
          </View>
          <View style={styles.trustPillJobs}>
            <Ionicons name="checkmark-circle" size={12} color={colors.brandPrimary} />
            <Text style={styles.trustJobsText}>
              {(fullUser?.completed_jobs ?? user.completed_jobs ?? 0)} completed
            </Text>
          </View>
        </View>
      </SafeAreaView>

      <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: 120 }}>
        {editing ? (
          <View>
            <Text style={styles.label}>Name</Text>
            <TextInput testID="profile-name-input" style={styles.input} value={name} onChangeText={setName} />
            <Text style={styles.label}>Username</Text>
            <TextInput
              testID="profile-username-input"
              style={styles.input}
              value={username}
              onChangeText={(v) => setUsername(v.toLowerCase().replace(/[^a-z0-9_]/g, ''))}
              placeholder="e.g. sara_rossi"
              placeholderTextColor={colors.muted}
              autoCapitalize="none"
            />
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
            <Text style={styles.label}>Country</Text>
            <Pressable
              style={[styles.input, styles.selectRow]}
              onPress={() => setCountryPickerOpen(true)}
              testID="profile-country-picker"
            >
              <Text style={country ? styles.selectValue : styles.selectPlaceholder}>
                {country ? `${findCountry(countryCode)?.flag || ''} ${country}` : 'Choose country'}
              </Text>
              <Ionicons name="chevron-forward" size={16} color={colors.muted} />
            </Pressable>
            <Text style={styles.label}>Currency</Text>
            <Pressable
              style={[styles.input, styles.selectRow]}
              onPress={() => setCurrencyPickerOpen(true)}
              testID="profile-currency-picker"
            >
              <Text style={currency ? styles.selectValue : styles.selectPlaceholder}>
                {currency
                  ? `${CURRENCIES[currency]?.symbol || ''} ${CURRENCIES[currency]?.name || currency}`
                  : 'Choose currency'}
              </Text>
              <Ionicons name="chevron-forward" size={16} color={colors.muted} />
            </Pressable>
            <Text style={styles.label}>Phone</Text>
            <TextInput testID="profile-phone-input" style={styles.input} value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
            <Text style={styles.label}>Skills (comma separated)</Text>
            <TextInput testID="profile-skills-input" style={styles.input} value={skillsText} onChangeText={setSkillsText} placeholder="cleaning, moving, gardening" placeholderTextColor={colors.muted} />
            <Text style={styles.label}>Account type</Text>
            <View style={styles.roleRow}>
              {(['both', 'customer', 'worker', 'seller'] as const).map(k => {
                const sel = accountType === k;
                return (
                  <Pressable
                    key={k}
                    testID={`profile-role-${k}`}
                    onPress={() => setAccountType(k)}
                    style={[styles.rolePill, sel && styles.rolePillSel]}
                  >
                    <Text style={[styles.rolePillText, sel && { color: colors.onBrandPrimary }]}>
                      {k[0].toUpperCase() + k.slice(1)}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            <View style={{ height: spacing.md }} />
            <Button testID="profile-save" title="Save changes" onPress={save} loading={saving} />
          </View>
        ) : (
          <View>
            <View style={styles.card}>
              <Text style={styles.cardTitle}>{t('profile.activity')}</Text>
              <Pressable style={styles.activityRow} onPress={() => router.push('/(tabs)/my-jobs' as any)} testID="profile-my-jobs">
                <View style={styles.activityIcon}><Ionicons name="briefcase-outline" size={18} color={colors.onBrandTertiary} /></View>
                <Text style={styles.activityText}>{t('profile.myJobs')}</Text>
                <Ionicons name="chevron-forward" size={18} color={colors.muted} />
              </Pressable>
              <Pressable style={styles.activityRow} onPress={() => router.push('/my-listings' as any)} testID="profile-my-listings">
                <View style={styles.activityIcon}><Ionicons name="storefront-outline" size={18} color={colors.onBrandTertiary} /></View>
                <Text style={styles.activityText}>{t('profile.myListings')}</Text>
                <Ionicons name="chevron-forward" size={18} color={colors.muted} />
              </Pressable>
              <Pressable style={styles.activityRow} onPress={() => router.push('/notifications' as any)} testID="profile-notifications">
                <View style={styles.activityIcon}><Ionicons name="notifications-outline" size={18} color={colors.onBrandTertiary} /></View>
                <Text style={styles.activityText}>{t('profile.notifications')}</Text>
                <Ionicons name="chevron-forward" size={18} color={colors.muted} />
              </Pressable>
              <Pressable style={styles.activityRow} onPress={() => router.push('/language' as any)} testID="profile-language">
                <View style={styles.activityIcon}><Ionicons name="language-outline" size={18} color={colors.onBrandTertiary} /></View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.activityText}>{t('profile.language')}</Text>
                  <Text style={{ color: colors.muted, fontSize: typography.size.sm, marginTop: 2 }}>
                    {currentLang?.flag} {currentLang?.native}
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color={colors.muted} />
              </Pressable>
              <Pressable style={styles.activityRow} onPress={() => router.push('/wallet' as any)} testID="profile-wallet">
                <View style={styles.activityIcon}><Ionicons name="wallet-outline" size={18} color={colors.onBrandTertiary} /></View>
                <Text style={styles.activityText}>Wallet & earnings</Text>
                <Ionicons name="chevron-forward" size={18} color={colors.muted} />
              </Pressable>
              <Pressable style={styles.activityRow} onPress={() => router.push('/premium' as any)} testID="profile-premium">
                <View style={[styles.activityIcon, { backgroundColor: '#FFEAB3' }]}>
                  <Ionicons name="star" size={16} color="#C69C1F" />
                </View>
                <Text style={styles.activityText}>
                  {user.is_premium ? 'Luvio Premium ✨' : 'Upgrade to Premium'}
                </Text>
                <Ionicons name="chevron-forward" size={18} color={colors.muted} />
              </Pressable>
              <Pressable style={styles.activityRow} onPress={() => router.push('/business' as any)} testID="profile-business">
                <View style={styles.activityIcon}><Ionicons name="business-outline" size={18} color={colors.onBrandTertiary} /></View>
                <Text style={styles.activityText}>
                  {user.is_business ? 'Business Account' : 'Business account'}
                </Text>
                <Ionicons name="chevron-forward" size={18} color={colors.muted} />
              </Pressable>
              <Pressable style={styles.activityRow} onPress={() => router.push('/about' as any)} testID="profile-about">
                <View style={styles.activityIcon}><Ionicons name="information-circle-outline" size={18} color={colors.onBrandTertiary} /></View>
                <Text style={styles.activityText}>{t('about.title')}</Text>
                <Ionicons name="chevron-forward" size={18} color={colors.muted} />
              </Pressable>
              <Pressable style={styles.activityRow} onPress={() => router.push('/legal' as any)} testID="profile-legal">
                <View style={styles.activityIcon}><Ionicons name="shield-outline" size={18} color={colors.onBrandTertiary} /></View>
                <Text style={styles.activityText}>Legal & Support</Text>
                <Ionicons name="chevron-forward" size={18} color={colors.muted} />
              </Pressable>
            </View>

            <View style={styles.card}>
              <Text style={styles.cardTitle}>{t('profile.aboutTitle')}</Text>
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
              <Text style={styles.logoutText}>{t('profile.logout')}</Text>
            </Pressable>
          </View>
        )}
      </ScrollView>

      <Modal transparent visible={otpModal} animationType="slide" onRequestClose={() => setOtpModal(false)}>
        <View style={styles.modalBg}>
          <Pressable style={{ flex: 1 }} onPress={() => setOtpModal(false)} />
          <View style={styles.sheet}>
            <View style={styles.sheetHandle} />
            <Text style={styles.sheetTitle}>Verify your phone</Text>
            <Text style={styles.sheetSub}>We sent a 6-digit code to {user.phone}</Text>
            {devCode ? (
              <View style={styles.devHint}>
                <Ionicons name="information-circle-outline" size={16} color={colors.onBrandTertiary} />
                <Text style={styles.devHintText}>DEV mode: code is <Text style={{ fontWeight: '800' }}>{devCode}</Text></Text>
              </View>
            ) : null}
            <TextInput
              testID="profile-verify-code"
              style={styles.otpInput}
              value={otpCode}
              onChangeText={setOtpCode}
              keyboardType="number-pad"
              maxLength={6}
              placeholder="123456"
              placeholderTextColor={colors.muted}
            />
            <View style={{ height: spacing.md }} />
            <Button testID="profile-verify-submit" title="Verify" onPress={verifyPhoneOtp} loading={otpBusy} />
            <View style={{ height: spacing.lg }} />
          </View>
        </View>
      </Modal>

      {/* Country picker modal */}
      <Modal visible={countryPickerOpen} animationType="slide" onRequestClose={() => setCountryPickerOpen(false)}>
        <SafeAreaView style={styles.root} edges={['top']}>
          <View style={styles.pickerHeader}>
            <Pressable onPress={() => setCountryPickerOpen(false)} style={styles.pickerClose}>
              <Ionicons name="close" size={22} color={colors.onSurface} />
            </Pressable>
            <Text style={styles.pickerHeaderTitle}>Choose country</Text>
            <View style={{ width: 36 }} />
          </View>
          <ScrollView>
            {COUNTRIES.map((c) => {
              const sel = countryCode === c.code;
              return (
                <Pressable
                  key={c.code}
                  style={[styles.pickerRow, sel && styles.pickerRowSel]}
                  onPress={() => {
                    setCountry(c.name);
                    setCountryCode(c.code);
                    // Auto-set currency from country if not manually chosen
                    if (!currency) {
                      const cur = currencyForCountry(c.code);
                      setCurrency(cur.code);
                    }
                    setCountryPickerOpen(false);
                  }}
                  testID={`country-${c.code}`}
                >
                  <Text style={styles.pickerFlag}>{c.flag}</Text>
                  <Text style={styles.pickerRowText}>{c.name}</Text>
                  {sel ? <Ionicons name="checkmark" size={18} color={colors.brandPrimary} /> : null}
                </Pressable>
              );
            })}
          </ScrollView>
        </SafeAreaView>
      </Modal>

      {/* Currency picker modal */}
      <Modal visible={currencyPickerOpen} animationType="slide" onRequestClose={() => setCurrencyPickerOpen(false)}>
        <SafeAreaView style={styles.root} edges={['top']}>
          <View style={styles.pickerHeader}>
            <Pressable onPress={() => setCurrencyPickerOpen(false)} style={styles.pickerClose}>
              <Ionicons name="close" size={22} color={colors.onSurface} />
            </Pressable>
            <Text style={styles.pickerHeaderTitle}>Choose currency</Text>
            <View style={{ width: 36 }} />
          </View>
          <ScrollView>
            {currencyOptions().map((c) => {
              const sel = currency === c.code;
              return (
                <Pressable
                  key={c.code}
                  style={[styles.pickerRow, sel && styles.pickerRowSel]}
                  onPress={() => { setCurrency(c.code); setCurrencyPickerOpen(false); }}
                  testID={`currency-${c.code}`}
                >
                  <Text style={styles.currencySymbol}>{c.symbol}</Text>
                  <Text style={styles.pickerRowText}>{c.name} ({c.code})</Text>
                  {sel ? <Ionicons name="checkmark" size={18} color={colors.brandPrimary} /> : null}
                </Pressable>
              );
            })}
          </ScrollView>
        </SafeAreaView>
      </Modal>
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
  avatarPress: { position: 'relative' },
  cameraBadge: {
    position: 'absolute', bottom: 0, right: 0,
    width: 24, height: 24, borderRadius: 12,
    backgroundColor: colors.brandPrimary,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 2, borderColor: colors.surfaceSecondary,
  },
  avatar: { width: 72, height: 72, borderRadius: 36, backgroundColor: colors.brandTertiary },
  avatarFallback: { alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: colors.onBrandTertiary, fontWeight: '700', fontSize: 28 },
  name: { fontSize: typography.size.xl, fontWeight: '700', color: colors.onSurface },
  email: { fontSize: typography.size.sm, color: colors.onSurfaceTertiary, marginTop: 2 },
  ratingRow: { flexDirection: 'row', alignItems: 'center', marginTop: spacing.xs },
  username: {
    color: colors.brandPrimary, fontSize: typography.size.sm,
    fontWeight: '700', marginTop: 2,
  },
  trustRow: {
    flexDirection: 'row', flexWrap: 'wrap', gap: 6,
    paddingHorizontal: spacing.lg, paddingBottom: spacing.md,
  },
  trustPill: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    paddingHorizontal: 8, paddingVertical: 4,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceTertiary,
    borderWidth: 1, borderColor: colors.border,
  },
  trustPillActive: {
    backgroundColor: colors.brandPrimary,
    borderColor: colors.brandPrimary,
  },
  trustText: { fontSize: 11, color: colors.onSurfaceSecondary, fontWeight: '700' },
  trustPillJobs: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    paddingHorizontal: 8, paddingVertical: 4,
    borderRadius: radius.pill,
    backgroundColor: colors.brandTertiary,
  },
  trustJobsText: { fontSize: 11, color: colors.onBrandTertiary, fontWeight: '700' },
  selectRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
  },
  selectValue: { color: colors.onSurface, fontSize: typography.size.base, fontWeight: '600' },
  selectPlaceholder: { color: colors.muted, fontSize: typography.size.base },
  pickerHeader: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: spacing.md, paddingVertical: spacing.sm,
    borderBottomWidth: 1, borderBottomColor: colors.divider,
    backgroundColor: colors.surfaceSecondary,
  },
  pickerHeaderTitle: { fontSize: typography.size.lg, fontWeight: '700', color: colors.onSurface },
  pickerClose: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: colors.surfaceTertiary,
    alignItems: 'center', justifyContent: 'center',
  },
  pickerRow: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    paddingHorizontal: spacing.lg, paddingVertical: 14,
    borderBottomWidth: 1, borderBottomColor: colors.divider,
  },
  pickerRowSel: { backgroundColor: colors.brandTertiary },
  pickerFlag: { fontSize: 22 },
  pickerRowText: { flex: 1, fontSize: typography.size.base, color: colors.onSurface, fontWeight: '600' },
  currencySymbol: {
    width: 28, fontSize: typography.size.lg, fontWeight: '800',
    color: colors.brandPrimary, textAlign: 'center',
  },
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
  activityRow: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.md,
    paddingVertical: spacing.sm,
    borderTopWidth: 1, borderTopColor: colors.divider,
  },
  activityIcon: {
    width: 32, height: 32, borderRadius: 16,
    backgroundColor: colors.brandTertiary,
    alignItems: 'center', justifyContent: 'center',
  },
  activityText: { flex: 1, color: colors.onSurface, fontSize: typography.size.base, fontWeight: '600' },
  verifiedPill: {
    flexDirection: 'row', alignItems: 'center', gap: 3,
    backgroundColor: colors.success, borderRadius: radius.pill,
    paddingHorizontal: 8, paddingVertical: 2,
  },
  verifiedText: { color: '#fff', fontSize: 10, fontWeight: '700' },
  verifyLink: { color: colors.brandPrimary, fontWeight: '700', fontSize: typography.size.sm, marginLeft: spacing.xs },
  roleBadge: {
    marginLeft: spacing.sm,
    paddingHorizontal: 8, paddingVertical: 2,
    borderRadius: radius.pill,
    backgroundColor: colors.brandTertiary,
  },
  roleBadgeText: { color: colors.onBrandTertiary, fontSize: 10, fontWeight: '700', letterSpacing: 0.5 },
  roleRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.xs },
  rolePill: {
    paddingHorizontal: spacing.md, paddingVertical: 8,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceTertiary,
    borderWidth: 1, borderColor: colors.border,
  },
  rolePillSel: { backgroundColor: colors.brandPrimary, borderColor: colors.brandPrimary },
  rolePillText: { fontSize: typography.size.sm, color: colors.onSurfaceSecondary, fontWeight: '600' },
  modalBg: { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)', justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg,
    padding: spacing.lg, paddingBottom: spacing.xl,
  },
  sheetHandle: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: colors.borderStrong, marginBottom: spacing.md },
  sheetTitle: { fontSize: typography.size.xl, fontWeight: '700', color: colors.onSurface },
  sheetSub: { color: colors.muted, marginTop: 4, fontSize: typography.size.sm },
  otpInput: {
    marginTop: spacing.md,
    backgroundColor: colors.surfaceTertiary, borderRadius: radius.md,
    padding: spacing.md, textAlign: 'center',
    fontSize: 24, letterSpacing: 8, fontWeight: '700', color: colors.onSurface,
  },
  devHint: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: colors.brandTertiary, borderRadius: radius.md,
    padding: spacing.sm, marginTop: spacing.sm,
  },
  devHintText: { color: colors.onBrandTertiary, fontSize: typography.size.sm, flexShrink: 1 },
});
