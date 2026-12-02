import { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { SymbolView } from 'expo-symbols';
import { useAppTheme } from '@/src/theme/AppThemeProvider';
import { selectPhoto, type SelectedPhoto } from '../services/photo';

export function PhotoSelection({ selected, current, onChange, disabled = false }: {
  selected: SelectedPhoto | null; current?: string; onChange: (value: SelectedPhoto | null) => void; disabled?: boolean;
}) {
  const { colors } = useAppTheme();
  const [error, setError] = useState('');
  const [selecting, setSelecting] = useState(false);
  async function choose() {
    setSelecting(true); setError('');
    try { const photo = await selectPhoto(); if (photo) onChange(photo); }
    catch (e) { setError(e instanceof Error ? e.message : 'Não foi possível selecionar a foto.'); }
    finally { setSelecting(false); }
  }
  const uri = selected?.uri ?? current;
  return <View style={styles.container}>
    <Text style={[styles.title, { color: colors.text }]}>Foto do atleta</Text>
    <Pressable accessibilityRole="button" accessibilityLabel={uri ? 'Trocar foto do atleta' : 'Escolher foto do atleta'}
      disabled={disabled || selecting} onPress={() => void choose()}
      style={[styles.avatarButton, { borderColor: colors.primary, backgroundColor: colors.surfaceMuted, opacity: disabled ? 0.6 : 1 }]}>
      {uri ? <Image source={{ uri }} accessibilityLabel="Prévia da foto do atleta" style={styles.photo} />
        : <SymbolView name={{ ios: 'person.fill', android: 'person', web: 'person' }} size={55} tintColor={colors.primary} />}
      <View style={[styles.camera, { backgroundColor: colors.primary, borderColor: colors.surface }]}>
        <SymbolView name={{ ios: 'camera.fill', android: 'photo_camera', web: 'photo_camera' }} size={17} tintColor={colors.surface} />
      </View>
    </Pressable>
    <Text style={[styles.help, { color: colors.textMuted }]}>{selecting ? 'Abrindo fotos…' : uri ? 'Toque na foto para trocar' : 'Toque no ícone para escolher uma foto'}</Text>
    <Text style={[styles.help, { color: colors.textMuted }]}>Opcional · JPG ou PNG · até 2 MB</Text>
    {!!selected && <Pressable accessibilityRole="button" accessibilityLabel="Descartar seleção de foto" disabled={disabled} onPress={() => onChange(null)}>
      <Text style={[styles.discard, { color: colors.primary }]}>Descartar seleção</Text>
    </Pressable>}
    {!!error && <Text accessibilityRole="alert" style={{ color: colors.error, textAlign: 'center' }}>{error}</Text>}
  </View>;
}
const styles = StyleSheet.create({
  container: { alignItems: 'center', gap: 7, marginBottom: 24 },
  title: { fontSize: 16, fontWeight: '700', marginBottom: 8 },
  avatarButton: { width: 112, height: 112, borderRadius: 56, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  photo: { width: 108, height: 108, borderRadius: 54 },
  camera: { position: 'absolute', right: -5, bottom: 1, width: 34, height: 34, borderRadius: 17, borderWidth: 3, alignItems: 'center', justifyContent: 'center' },
  help: { fontSize: 12, lineHeight: 18, textAlign: 'center' },
  discard: { fontSize: 13, fontWeight: '700', paddingVertical: 8 },
});
