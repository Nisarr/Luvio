import * as ImagePicker from 'expo-image-picker';

export async function pickImage(): Promise<string | null> {
  const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (perm.status !== 'granted') return null;
  const res = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ImagePicker.MediaTypeOptions.Images,
    allowsEditing: true,
    quality: 0.5,
    base64: true,
  });
  if (res.canceled || !res.assets || !res.assets[0]) return null;
  const asset = res.assets[0];
  const b64 = asset.base64;
  if (!b64) return null;
  const type = asset.mimeType || 'image/jpeg';
  return `data:${type};base64,${b64}`;
}
