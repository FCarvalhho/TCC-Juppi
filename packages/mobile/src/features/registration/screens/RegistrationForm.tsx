import { FocusManagedModal } from '@/src/components/FocusManagedModal';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { Animated, Easing, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useAppTheme } from '@/src/theme/AppThemeProvider';
import type { Palette } from '@/src/theme/palette';
import { PasswordVisibilityButton } from '@/src/components/PasswordVisibilityButton';
import { PrimaryButton } from '@/src/components/PrimaryButton';
import { maskDocument, maskPhone } from '@/src/lib/registrationMasks';
import { useRegistrationForm } from '../hooks/useRegistrationForm';
import type { RegistrationService, UserRole } from '../types/registration';

export function RegistrationForm({ role, service, onFieldError }: { role: UserRole; service: RegistrationService; onFieldError: (field: TextInput | null) => void }) {
  const router = useRouter();
  const { colors } = useAppTheme();
  const form = useRegistrationForm(role, service);
  const inputs = useRef<Record<string, TextInput | null>>({});
  const [showSuccess, setShowSuccess] = useState(false);
  const field = (key: string) => ({ error: form.fieldErrors[key], editable: !form.loading });
  async function submit() {
    const first = await form.submit();
    if (first === 'success') { setShowSuccess(true); return; }
    if (first) {
      inputs.current[first]?.focus();
      setTimeout(() => onFieldError(inputs.current[first]), 250);
    }
  }
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [entranceOpacity] = useState(() => new Animated.Value(0));

  useEffect(() => {
    const animation = Animated.timing(entranceOpacity, {
      toValue: 1,
      duration: 220,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: Platform.OS !== 'web',
    });
    animation.start();
    return () => animation.stop();
  }, [entranceOpacity]);


  return (
    <Animated.View style={[styles.form, { opacity: entranceOpacity }]}>
      <Text style={[styles.formHint, { color: colors.textMuted }]}>Preencha seus dados básicos para começar.</Text>
      <Field label={role === 'owner' ? 'Razão social / nome do titular' : 'Nome completo'} icon="person" {...field('name')} inputRef={input => { inputs.current.name = input; }} value={form.name} maxLength={150} onChangeText={form.setName} colors={colors} autoComplete="name" />
      <Field label={role==='owner'?'CPF ou CNPJ':'CPF'} icon="person" {...field('document')} inputRef={input => { inputs.current.document = input; }} value={maskDocument(form.document)} maxLength={role==='owner'?18:14} keyboardType="number-pad" onChangeText={value=>form.setDocument(value.replace(/\D/g,'').slice(0,role==='owner'?14:11))} colors={colors}/>
      {role==='athlete'?<Field label="Nascimento (DD/MM/AAAA)" maxLength={10} keyboardType="number-pad" icon="person" {...field('birthDate')} inputRef={input => { inputs.current.birthDate = input; }} value={form.birthDate} onChangeText={form.setBirthDate} colors={colors}/>:<Field label="Telefone" icon="person" {...field('phone')} inputRef={input => { inputs.current.phone = input; }} value={maskPhone(form.phone)} maxLength={15} keyboardType="number-pad" onChangeText={form.setPhone} colors={colors}/>}
      <Field label="E-mail" icon="email" {...field('email')} inputRef={input => { inputs.current.email = input; }} value={form.email} maxLength={255} onChangeText={form.setEmail} colors={colors}
        autoCapitalize="none" keyboardType="email-address" autoComplete="email" />
      <Field label="Senha (12 a 128 caracteres)" icon="password" {...field('password')} inputRef={input => { inputs.current.password = input; }} value={form.password} maxLength={128} onChangeText={form.setPassword} colors={colors}
        secureTextEntry={!showPassword} autoComplete="new-password" showPassword={showPassword}
        onTogglePassword={() => setShowPassword(current => !current)} />
      <Field label="Confirmar senha" icon="password" {...field('confirmPassword')} inputRef={input => { inputs.current.confirmPassword = input; }} value={form.confirmPassword} maxLength={128} onChangeText={form.setConfirmPassword} colors={colors}
        secureTextEntry={!showConfirmation} autoComplete="new-password" showPassword={showConfirmation}
        onTogglePassword={() => setShowConfirmation(current => !current)} />

      {!!form.feedback && !form.success && <Text accessibilityRole="alert" style={[styles.feedback, { color: colors.error }]}>{form.feedback}</Text>}
      <PrimaryButton label={form.success ? 'Conta criada' : 'Criar conta'} onPress={() => void submit()}
        loading={form.loading} disabled={form.success} />
      <Text style={[styles.formNote, { color: colors.textMuted }]}>Seus dados serão enviados para criar sua conta.</Text>
      <FocusManagedModal visible={showSuccess} transparent animationType="fade" onRequestClose={() => setShowSuccess(false)}>
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>Conta criada!</Text>
            <Text style={[styles.modalMessage, { color: colors.textMuted }]}>Seu cadastro foi concluído. Entre com seu e-mail e senha para acessar o Juppi.</Text>
            <PrimaryButton label="Ir para o login" onPress={() => router.replace('/')} />
            <Pressable accessibilityRole="button" accessibilityLabel="Fechar aviso e continuar no cadastro" onPress={() => setShowSuccess(false)} style={styles.modalDismiss}>
              <Text style={{ color: colors.primary }}>Continuar no cadastro</Text>
            </Pressable>
          </View>
        </View>
      </FocusManagedModal>
    </Animated.View>
  );
}

type FieldProps = {
  label: string;
  icon: 'person' | 'email' | 'password';
  value: string;
  onChangeText: (value: string) => void;
  colors: Palette;
  maxLength?:number;
  autoCapitalize?: 'none';
  keyboardType?: 'email-address' | 'number-pad';
  inputRef?: (input: TextInput | null) => void;
  error?: string;
  editable?: boolean;
  autoComplete?: 'name' | 'email' | 'new-password';
  secureTextEntry?: boolean;
  showPassword?: boolean;
  onTogglePassword?: () => void;
};

const FIELD_ICONS = {
  person: { ios: 'person.fill', android: 'person', web: 'person' },
  email: { ios: 'envelope.fill', android: 'email', web: 'email' },
  password: { ios: 'lock.fill', android: 'lock', web: 'lock' },
} as const;

function Field({ inputRef, error, label, icon, value, onChangeText, colors, showPassword, onTogglePassword, ...inputProps }: FieldProps) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={styles.field}>
      <Text style={[styles.label, { color: colors.text }]}>{label}</Text>
      <View style={[styles.inputWrapper, { backgroundColor: colors.surfaceMuted, borderColor: error ? colors.error : focused ? colors.primary : colors.border }]}>
        <SymbolView name={FIELD_ICONS[icon]} size={20} tintColor={colors.primary} style={styles.inputIcon} />
        <TextInput ref={inputRef} accessibilityLabel={label} accessibilityHint={error} value={value} onChangeText={onChangeText}
          placeholder={label} placeholderTextColor={colors.textMuted}
          onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
          style={[styles.input, { color: colors.text }]} {...inputProps} />
        {onTogglePassword && <PasswordVisibilityButton visible={!!showPassword} onToggle={onTogglePassword} animated={false} />}
      </View>
      {!!error && <Text accessibilityRole="alert" style={{color: colors.error, marginTop: 6, fontSize: 13}}>{error}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  form: { paddingHorizontal: 4, paddingTop: 6, paddingBottom: 12 },
  formHint: { fontSize: 13, lineHeight: 19, marginBottom: 20 },
  field: { marginBottom: 16 },
  label: { fontSize: 13, fontWeight: '700', marginBottom: 8 },
  inputWrapper: { minHeight: 54, paddingHorizontal: 14, borderWidth: 1, borderRadius: 12, flexDirection: 'row', alignItems: 'center' },
  inputIcon: { width: 20, height: 20, marginRight: 12 },
  input: { flex: 1, minHeight: 52, fontSize: 15 },
  feedback: { fontSize: 13, lineHeight: 19, marginBottom: 14 },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0, 0, 0, 0.55)', justifyContent: 'center', padding: 24 },
  modalCard: { width: '100%', maxWidth: 420, alignSelf: 'center', borderWidth: 1, borderRadius: 20, padding: 24 },
  modalTitle: { fontSize: 22, fontWeight: '800', marginBottom: 10 },
  modalMessage: { fontSize: 15, lineHeight: 22, marginBottom: 24 },
  modalDismiss: { alignItems: 'center', padding: 14, marginTop: 6 },
  formNote: { fontSize: 11, lineHeight: 16, textAlign: 'center', marginTop: 14 },
});
