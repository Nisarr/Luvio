// Web implementation of LuvioMap — uses OpenStreetMap embed (no API key needed).
// Metro auto-picks this file for web builds.
import React from 'react';
import { View, StyleSheet, Pressable, Text } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius } from '@/src/theme/tokens';

export type MapPin = {
  id: string;
  lat: number;
  lng: number;
  title?: string;
  type?: 'job' | 'sell' | 'giveaway' | 'me';
};

type Props = {
  center: { lat: number; lng: number };
  zoom?: number;
  pins?: MapPin[];
  showUserLocation?: boolean;
  onPinPress?: (pin: MapPin) => void;
  onMapPress?: (lat: number, lng: number) => void;
  style?: any;
  interactive?: boolean;
};

export function LuvioMap({
  center, zoom = 13, pins = [], style,
}: Props) {
  const dLat = 0.02 * Math.max(1, 18 - zoom);
  const dLng = 0.02 * Math.max(1, 18 - zoom);
  const minLat = center.lat - dLat;
  const maxLat = center.lat + dLat;
  const minLng = center.lng - dLng;
  const maxLng = center.lng + dLng;
  const marker = pins[0] || { lat: center.lat, lng: center.lng };
  const src = `https://www.openstreetmap.org/export/embed.html?bbox=${minLng}%2C${minLat}%2C${maxLng}%2C${maxLat}&layer=mapnik&marker=${marker.lat}%2C${marker.lng}`;

  return (
    <View style={[styles.container, style]}>
      {/* eslint-disable-next-line react/forbid-elements */}
      {React.createElement('iframe', {
        src,
        style: { width: '100%', height: '100%', border: 0 },
        title: 'Map',
        loading: 'lazy',
      })}
      {pins.length > 1 ? (
        <View style={styles.webBadge}>
          <Ionicons name="location" size={14} color="#fff" />
          <Text style={styles.webBadgeText}>{pins.length} pins</Text>
        </View>
      ) : null}
    </View>
  );
}

export function MapPlaceholder({ label, onPress }: { label?: string; onPress?: () => void }) {
  return (
    <Pressable style={styles.placeholder} onPress={onPress}>
      <Ionicons name="map-outline" size={28} color={colors.muted} />
      <Text style={styles.placeholderText}>{label || 'Tap to open in Maps'}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    minHeight: 180,
    borderRadius: radius.md,
    overflow: 'hidden',
    backgroundColor: colors.surfaceTertiary,
  },
  placeholder: {
    minHeight: 140,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceTertiary,
    borderWidth: 1,
    borderColor: colors.border,
    borderStyle: 'dashed',
  },
  placeholderText: { color: colors.muted, marginTop: 6, fontSize: 13 },
  webBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.brandPrimary,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  webBadgeText: { color: '#fff', fontWeight: '700', fontSize: 11 },
});
