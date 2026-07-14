import { Platform, Linking, Alert } from 'react-native';

/**
 * Opens the native map app with directions to a destination.
 * - iOS: Apple Maps by default (falls back to Google Maps if installed)
 * - Android: Google Maps
 * - Web: Google Maps in a new tab
 */
export async function openDirections(
  lat: number,
  lng: number,
  label?: string,
): Promise<void> {
  const encLabel = encodeURIComponent(label || 'Destination');
  const latLng = `${lat},${lng}`;

  let url: string;
  if (Platform.OS === 'ios') {
    // Apple Maps deep link with driving directions
    url = `http://maps.apple.com/?daddr=${latLng}&q=${encLabel}`;
  } else if (Platform.OS === 'android') {
    // Google Maps navigation intent
    url = `google.navigation:q=${latLng}`;
  } else {
    // Web: open Google Maps directions in new tab
    url = `https://www.google.com/maps/dir/?api=1&destination=${latLng}`;
  }

  try {
    const supported = await Linking.canOpenURL(url);
    if (supported) {
      await Linking.openURL(url);
      return;
    }
  } catch {
    /* fall through to web fallback */
  }

  // Universal fallback → Google Maps in browser
  const fallback = `https://www.google.com/maps/search/?api=1&query=${latLng}`;
  try {
    await Linking.openURL(fallback);
  } catch (e: any) {
    Alert.alert('Cannot open maps', e?.message || 'Please install a maps app.');
  }
}

/** Opens a location pin (view-only, not directions) in the platform default map app. */
export async function openMapPin(
  lat: number,
  lng: number,
  label?: string,
): Promise<void> {
  const encLabel = encodeURIComponent(label || 'Location');
  const latLng = `${lat},${lng}`;

  let url: string;
  if (Platform.OS === 'ios') {
    url = `http://maps.apple.com/?ll=${latLng}&q=${encLabel}`;
  } else if (Platform.OS === 'android') {
    url = `geo:${latLng}?q=${latLng}(${encLabel})`;
  } else {
    url = `https://www.google.com/maps/search/?api=1&query=${latLng}`;
  }

  try {
    await Linking.openURL(url);
  } catch (e: any) {
    Alert.alert('Cannot open maps', e?.message || 'Please install a maps app.');
  }
}

/**
 * Free forward geocoding via Nominatim (OpenStreetMap).
 * Returns up to 5 matches. Rate-limited to ~1 req/sec — do not spam.
 */
export type GeocodeResult = {
  display_name: string;
  lat: number;
  lng: number;
};

export async function geocodeSearch(query: string): Promise<GeocodeResult[]> {
  if (!query || query.trim().length < 2) return [];
  const url = `https://nominatim.openstreetmap.org/search?format=json&limit=5&q=${encodeURIComponent(query)}`;
  try {
    const res = await fetch(url, {
      headers: { 'Accept-Language': 'en', 'User-Agent': 'LuvioApp/1.0' },
    });
    if (!res.ok) return [];
    const data = (await res.json()) as { display_name: string; lat: string; lon: string }[];
    return data.map((r) => ({
      display_name: r.display_name,
      lat: parseFloat(r.lat),
      lng: parseFloat(r.lon),
    }));
  } catch {
    return [];
  }
}
