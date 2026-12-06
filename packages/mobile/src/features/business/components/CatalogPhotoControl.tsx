import { useEffect, useState } from 'react';
import { Alert, Image, Platform, Text, View } from 'react-native';
import { PrimaryButton } from '@/src/components/PrimaryButton';
import { useAppTheme } from '@/src/theme/AppThemeProvider';
import { api } from '../../live/api';
import { photoForm, type SelectedPhoto } from '../../profile/services/photo';
import { selectCatalogPhoto } from '../../catalog/services/selectCatalogPhoto';

type Kind = 'arena' | 'court';
export function CatalogPhotoControl({ kind, id, hasPhoto, onChange }: { kind: Kind; id: string; hasPhoto: boolean; onChange: () => void }) {
  const { colors } = useAppTheme();
  const [current, setCurrent] = useState('');
  const [selected, setSelected] = useState<SelectedPhoto | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  useEffect(() => {
    if (!hasPhoto) return;
    let active = true;
    api.catalogPhoto(kind, id).then(src => { if (active) setCurrent(src); }).catch(() => { if (active) setError('Não foi possível carregar a foto atual.'); });
    return () => { active = false; };
  }, [kind, id, hasPhoto]);
  async function choose() {
    try { const image = await selectCatalogPhoto(); if (image) { setSelected(image); setError(''); setNotice(''); } }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Não foi possível escolher a foto.'); }
  }
  async function upload() {
    if (!selected || busy) return;
    setBusy(true); setError(''); setNotice('');
    try {
      await api.call(kind === 'arena' ? 'catalogPhotoArenaUpload' : 'catalogPhotoCourtUpload', { params: { [kind === 'arena' ? 'arena' : 'quadra']: id }, body: await photoForm(selected) });
      setCurrent(await api.catalogPhoto(kind, id)); setSelected(null); setNotice('Foto salva.'); onChange();
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Não foi possível salvar a foto.'); }
    finally { setBusy(false); }
  }
  async function remove() {
    setBusy(true); setError(''); setNotice('');
    try {
      await api.call(kind === 'arena' ? 'catalogPhotoArenaRemove' : 'catalogPhotoCourtRemove', { params: { [kind === 'arena' ? 'arena' : 'quadra']: id } });
      setCurrent(''); setSelected(null); setNotice('Foto removida.'); onChange();
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Não foi possível remover a foto.'); }
    finally { setBusy(false); }
  }
  function confirmRemove() {
    if (Platform.OS === 'web') { if (window.confirm('Remover esta foto?')) void remove(); return; }
    Alert.alert('Remover foto?', 'A imagem deixará de aparecer no catálogo.', [{ text: 'Manter', style: 'cancel' }, { text: 'Remover', style: 'destructive', onPress: () => void remove() }]);
  }
  return <View style={{ gap: 10 }}>
    {!!(selected?.uri || current) && <Image source={{ uri: selected?.uri || current }} resizeMode="cover" accessibilityLabel={`Foto ${kind === 'arena' ? 'da arena' : 'da quadra'}`} style={{ width: '100%', height: 190, borderRadius: 12 }} />}
    <PrimaryButton secondary label={selected || current ? 'Trocar foto principal' : 'Escolher foto principal'} disabled={busy} onPress={() => void choose()} />
    <Text style={{ color: colors.textMuted, fontSize: 12 }}>JPG ou PNG, até 2 MB e 4096 × 4096 pixels.</Text>
    {!!selected && <PrimaryButton label="Salvar foto" disabled={busy} loading={busy} onPress={() => void upload()} />}
    {(!!current || hasPhoto) && <PrimaryButton secondary label="Remover foto" disabled={busy} onPress={confirmRemove} />}
    {!!notice && <Text accessibilityRole="alert" style={{ color: colors.success }}>{notice}</Text>}
    {!!error && <Text accessibilityRole="alert" style={{ color: colors.error }}>{error}</Text>}
  </View>;
}
