import { Platform } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { validatePhoto } from '../profileService';

export type SelectedPhoto = { uri: string; name: string; type: string; size: number; file?: File };
export async function selectPhoto(): Promise<SelectedPhoto | null> {
  const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.85 });
  if (result.canceled) return null;
  const asset = result.assets[0];
  const type = asset.mimeType ?? (asset.uri.toLowerCase().endsWith('.png') ? 'image/png' : 'image/jpeg');
  const photo = { uri: asset.uri, name: type === 'image/png' ? 'foto.png' : 'foto.jpg', type, size: asset.fileSize ?? asset.file?.size ?? 0, file: asset.file };
  validatePhoto(photo.type, photo.size);
  return photo;
}
export async function photoForm(photo: SelectedPhoto): Promise<FormData> {
  validatePhoto(photo.type, photo.size);
  const form = new FormData();
  if (Platform.OS === 'web') {
    const blob = photo.file ?? await (await fetch(photo.uri)).blob();
    validatePhoto(blob.type, blob.size);
    form.append('foto', blob, photo.name);
  } else form.append('foto', { uri: photo.uri, name: photo.name, type: photo.type } as unknown as Blob);
  return form;
}
