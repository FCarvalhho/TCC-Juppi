import { useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TextInput, View } from 'react-native';
import { AppPage } from '@/src/components/AppPage';
import { PrimaryButton } from '@/src/components/PrimaryButton';
import { useAppTheme } from '@/src/theme/AppThemeProvider';
import { useAuthSession } from '../../auth/session/AuthSessionProvider';
import { useProfileEditor } from '../useProfileEditor';
import { PhotoSelection } from '../components/PhotoSelection';
import { photoForm, type SelectedPhoto } from '../services/photo';

export function EditProfileScreen() {
  const { account, signIn } = useAuthSession();
  const { colors, mode } = useAppTheme();
  const kind = account?.role === 'owner' ? 'owner' : 'athlete';
  const editor = useProfileEditor(kind, name => { if (account) signIn({ ...account, name }); });
  const [confirmRemoval,setConfirmRemoval]=useState(false);
  const [selected, setSelected] = useState<SelectedPhoto | null>(null);
  const [photoError, setPhotoError] = useState('');
  const [sending, setSending] = useState(false);
  const disabled = editor.busy || sending;
  async function upload() {
    if (!selected) return;
    setSending(true); setPhotoError('');
    try { if (await editor.savePhoto(await photoForm(selected), selected.uri)) setSelected(null); }
    catch (e) { setPhotoError(e instanceof Error ? e.message : 'Não foi possível enviar a foto.'); }
    finally { setSending(false); }
  }
  const p = editor.profile;
  const field = (label: string, value: string, onChange?: (v: string) => void, maxLength?: number) => <View style={styles.field} key={label}>
    <Text style={[styles.label, { color: colors.text }]}>{label}</Text>
    <TextInput accessibilityLabel={label} value={value} editable={!!onChange && !disabled} onChangeText={onChange} maxLength={maxLength}
      style={[styles.input, { color: onChange ? colors.text : colors.textMuted, backgroundColor: colors.surface, borderColor: colors.border }]} />
  </View>;
  return <AppPage title="Configurações" subtitle="Meu cadastro">
    {editor.loading ? <ActivityIndicator color={colors.primary} /> : p && <>
      <Text style={[styles.heading, { color: colors.text }]}>Editar meu cadastro</Text>
      {field(kind === 'athlete' ? 'Nome completo' : 'Razão social / nome do titular', p.name, v => editor.change('name', v), kind === 'athlete' ? 150 : 150)}
      {kind === 'owner' && <>{field('Nome fantasia', p.tradeName, v => editor.change('tradeName', v), 150)}{field('Telefone', p.phone, v => editor.change('phone', v), 20)}</>}
      {field('E-mail', p.email)}{field(kind === 'athlete' ? 'CPF' : 'CPF / CNPJ', p.document)}
      {kind === 'athlete' && field('Data de nascimento', p.birthDate)}
      <Text style={[styles.note, { color: colors.textMuted }]}>E-mail, documento e nascimento não podem ser alterados pelo serviço atual.</Text>
      <PrimaryButton label="Salvar cadastro" onPress={() => void editor.save()} disabled={disabled} loading={editor.busy} />
      {kind === 'athlete' && <View style={styles.section}>
        <PhotoSelection selected={selected} current={editor.photo} onChange={setSelected} disabled={disabled} />
        {!!selected && <PrimaryButton label="Salvar foto" onPress={() => void upload()} disabled={disabled} loading={sending} />}
        {p.hasPhoto && !selected && <PrimaryButton label="Remover foto" secondary disabled={disabled} onPress={() => setConfirmRemoval(true)} />}
      {confirmRemoval && <><Text style={{color:colors.text}}>Remover a foto? Seu cadastro será mantido.</Text><PrimaryButton label="Confirmar remoção" disabled={disabled} onPress={()=>void editor.removePhoto().then(()=>setConfirmRemoval(false))}/><PrimaryButton label="Manter foto" secondary onPress={()=>setConfirmRemoval(false)}/></>}
      </View>}
    </>}
    {!!editor.notice && <Text accessibilityRole="alert" style={[styles.note, { color: colors.success }]}>{editor.notice}</Text>}
    {!!(editor.error || photoError) && <><Text accessibilityRole="alert" style={[styles.note, { color: colors.error }]}>{editor.error || photoError}</Text><PrimaryButton label="Recarregar cadastro" secondary disabled={disabled} onPress={() => { setSelected(null); setPhotoError(''); editor.reload(); }} /></>}
    <Text style={[styles.note, { color: colors.textMuted }]}>Aparência automática · modo {mode === 'dark' ? 'escuro' : 'claro'} do sistema.</Text>
  </AppPage>;
}
const styles = StyleSheet.create({ heading: { fontSize: 22, fontWeight: '800', marginBottom: 18 }, field: { marginBottom: 15 }, label: { fontSize: 13, fontWeight: '700', marginBottom: 7 }, input: { minHeight: 52, borderWidth: 1, borderRadius: 12, paddingHorizontal: 14, fontSize: 15 }, note: { fontSize: 13, lineHeight: 20, marginVertical: 14 }, section: { marginTop: 28 } });
