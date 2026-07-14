// Native (iOS/Android) implementation of LuvioMap.
// iOS: Apple Maps (default). Android: Google Maps (requires API key in app.json for production).
import React from 'react';
import { View, StyleSheet, Platform, Pressable, Text } from 'react-native';
import RNMap, { Marker, PROVIDER_GOOGLE } from 'react-native-maps';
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

const pinColor = (t?: MapPin['type']) => {
  switch (t) {
    case 'job': return colors.brandPrimary;
    case 'sell': return '#E07A2B';
    case 'giveaway': return '#7C4DFF';
    case 'me': return '#2E7DFA';
    default: return colors.brandPrimary;
  }
};

export function LuvioMap({
  center, zoom = 13, pins = [], showUserLocation = true,
  onPinPress, onMapPress, style, interactive = true,
}: Props) {
  const factor = Math.max(0.5, 14 / Math.max(1, zoom));
  return (
    <View style={[styles.container, style]}>
      <RNMap
        provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined}
        style={StyleSheet.absoluteFill}
        initialRegion={{
          latitude: center.lat,
          longitude: center.lng,
          latitudeDelta: 0.05 * factor,
          longitudeDelta: 0.05 * factor,
        }}
        showsUserLocation={showUserLocation}
        showsMyLocationButton={interactive}
        onPress={interactive && onMapPress ? (e) => {
          const { latitude, longitude } = e.nativeEvent.coordinate;
          onMapPress(latitude, longitude);
        } : undefined}
        pitchEnabled={interactive}
        rotateEnabled={interactive}
        scrollEnabled={interactive}
        zoomEnabled={interactive}
      >
        {pins.map((p) => (
          <Marker
            key={p.id}
            coordinate={{ latitude: p.lat, longitude: p.lng }}
            title={p.title}
            pinColor={pinColor(p.type)}
            onPress={onPinPress ? () => onPinPress(p) : undefined}
          />
        ))}
      </RNMap>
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
});
