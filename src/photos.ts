import { Alert, Platform } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Directory, File, Paths } from 'expo-file-system';

/**
 * Pick (or shoot) a photo and keep a copy inside the app's own storage,
 * so it survives even if the original is deleted from the gallery.
 * Returns the saved uri, or null if cancelled.
 */
export async function addPhoto(source: 'library' | 'camera'): Promise<string | null> {
  const isWeb = Platform.OS === 'web';
  if (source === 'camera') {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Camera blocked', 'Allow camera access in Settings to snap photos.');
      return null;
    }
  }
  const opts: ImagePicker.ImagePickerOptions = {
    mediaTypes: ['images'],
    quality: 0.6,
    allowsEditing: !isWeb,
    base64: isWeb, // web has no file system, so store the image inline
  };
  const res =
    source === 'camera'
      ? await ImagePicker.launchCameraAsync(opts)
      : await ImagePicker.launchImageLibraryAsync(opts);
  if (res.canceled || !res.assets?.length) return null;
  const asset = res.assets[0];

  if (isWeb) {
    return asset.base64 ? `data:${asset.mimeType ?? 'image/jpeg'};base64,${asset.base64}` : asset.uri;
  }

  try {
    const dir = new Directory(Paths.document, 'photos');
    if (!dir.exists) dir.create();
    const ext = (asset.uri.split('.').pop() || 'jpg').split('?')[0];
    const dest = new File(dir, `${Date.now()}-${Math.round(Math.random() * 1e6)}.${ext}`);
    await new File(asset.uri).copy(dest);
    return dest.uri;
  } catch {
    return asset.uri;
  }
}

export function deletePhoto(uri: string) {
  if (Platform.OS === 'web' || !uri.startsWith('file:')) return;
  try {
    const f = new File(uri);
    if (f.exists) f.delete();
  } catch {}
}
