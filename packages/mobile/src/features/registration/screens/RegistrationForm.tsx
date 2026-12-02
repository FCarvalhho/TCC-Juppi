import { useEffect, useState } from 'react';
import { useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { Animated, Easing, Platform, StyleSheet, Text, TextInput, View } from 'react-native';
import { useAppTheme } from '@/src/theme/AppThemeProvider';
import type { Palette } from '@/src/theme/palette';
import { PasswordVisibilityButton, useSharedPasswordTransition } from '@/src/components/PasswordVisibilityButton';
import { PrimaryButton } from '@/src/components/PrimaryButton';
import { useRegistrationForm } from '../hooks/useRegistrationForm';
import type { RegistrationService, UserRole } from '../types/registration';

export function RegistrationForm({ role, service }: { role: UserRole; service: RegistrationService }) {
  const router = useRouter();
  const { colors } = useAppTheme();
  const form = useRegistrationForm(role, service);
  const [showPassword, setShowPassword] = useState(false);
  const passwordTransition = useSharedPasswordTransition(() => setShowPassword((current) => !current));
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
      <Field label={role === 'owner' ? 'Razão social / nome do titular' : 'Nome completo'} icon="person" value={form.name} maxLength={150} onChangeText={form.setName} colors={colors} autoComplete="name" />
      {<><Field label={role==='owner'?'CPF ou CNPJ (somente números)':'CPF (somente números)'} icon="person" value={form.document} maxLength={role==='owner'?14:11} onChangeText={value=>{form.setDocument(value.replace(/\D/g,''));form.setDocumentType(value.replace(/\D/g,'').length>11?'CNPJ':'CPF');}} colors={colors}/>{role==='athlete'?<Field label="Nascimento (AAAA-MM-DD)" icon="person" value={form.birthDate} onChangeText={form.setBirthDate} colors={colors}/>:<Field label="Telefone" icon="person" value={form.phone} maxLength={20} onChangeText={form.setPhone} colors={colors}/>}</>}
      <Field label="E-mail" icon="email" value={form.email} maxLength={255} onChangeText={form.setEmail} colors={colors}
        autoCapitalize="none" keyboardType="email-address" autoComplete="email" />
      <Field label="Senha (12 a 128 caracteres)" icon="password" value={form.password} maxLength={128} onChangeText={form.setPassword} colors={colors}
        secureTextEntry={!showPassword} autoComplete="new-password" showPassword={showPassword}
        onTogglePassword={passwordTransition.toggle} passwordTransition={passwordTransition} />
      <Field label="Confirmar senha" icon="password" value={form.confirmPassword} maxLength={128} onChangeText={form.setConfirmPassword} colors={colors}
        secureTextEntry={!showPassword} autoComplete="new-password" showPassword={showPassword}
        onTogglePassword={passwordTransition.toggle} passwordTransition={passwordTransition} />

      {!!form.feedback && <Text accessibilityRole="alert" style={[styles.feedback, { color: form.success ? colors.success : colors.error }]}>{form.feedback}</Text>}
      <PrimaryButton label={form.success ? 'Conta criada' : 'Criar conta'} onPress={() => void form.submit()}
        loading={form.loading} disabled={form.success} />
      {form.success && <View style={styles.continueButton}>
        <PrimaryButton label="Ir para o login" secondary
          onPress={() => router.replace('/')} />
      </View>}
      <Text style={[styles.formNote, { color: colors.textMuted }]}>Seus dados serão enviados para criar sua conta.</Text>
    </Animated.View>
  );
}

type FieldProps = {
  label: string;
  icon: 'person' | 'arena' | 'email' | 'password';
  value: string;
  onChangeText: (value: string) => void;
  colors: Palette;
  maxLength?:number;
  autoCapitalize?: 'none';
  keyboardType?: 'email-address';
  autoComplete?: 'name' | 'email' | 'new-password';
  secureTextEntry?: boolean;
  showPassword?: boolean;
  onTogglePassword?: () => void;
  passwordTransition?: ReturnType<typeof useSharedPasswordTransition>;
};

const FIELD_ICONS = {
  person: { ios: 'person.fill', android: 'person', web: 'person' },
  arena: { ios: 'building.2.fill', android: 'business', web: 'business' },
  email: { ios: 'envelope.fill', android: 'email', web: 'email' },
  password: { ios: 'lock.fill', android: 'lock', web: 'lock' },
} as const;

function Field({ label, icon, value, onChangeText, colors, showPassword, onTogglePassword, passwordTransition, ...inputProps }: FieldProps) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={styles.field}>
      <Text style={[styles.label, { color: colors.text }]}>{label}</Text>
      <View style={[styles.inputWrapper, { backgroundColor: colors.surfaceMuted, borderColor: focused ? colors.primary : colors.border }]}>
        <SymbolView name={FIELD_ICONS[icon]} size={20} tintColor={colors.primary} style={styles.inputIcon} />
        <TextInput accessibilityLabel={label} value={value} onChangeText={onChangeText}
          placeholder={label} placeholderTextColor={colors.textMuted}
          onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
          style={[styles.input, { color: colors.text }]} {...inputProps} />
        {onTogglePassword && <PasswordVisibilityButton visible={!!showPassword} onToggle={onTogglePassword} transition={passwordTransition} />}
      </View>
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
  continueButton: { marginTop: 10 },
  formNote: { fontSize: 11, lineHeight: 16, textAlign: 'center', marginTop: 14 },
});
