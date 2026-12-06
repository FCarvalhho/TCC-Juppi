import * as ImagePicker from 'expo-image-picker';
import { validatePhoto } from '../../profile/profileService';
import type { SelectedPhoto } from '../../profile/services/photo';

export async function selectCatalogPhoto(): Promise<SelectedPhoto | null> {
  const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.85 });
  if (result.canceled) return null;
  const asset = result.assets[0];
  const type = asset.mimeType ?? (asset.uri.toLowerCase().endsWith('.png') ? 'image/png' : 'image/jpeg');
  const selected = { uri: asset.uri, name: type === 'image/png' ? 'arena.png' : 'arena.jpg', type, size: asset.fileSize ?? asset.file?.size ?? 0, file: asset.file };
  validatePhoto(selected.type, selected.size);
  if (asset.width > 4096 || asset.height > 4096) throw new Error('A imagem deve ter no máximo 4096 × 4096 pixels.');
  return selected;
}
