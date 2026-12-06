import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Easing,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { SymbolView } from 'expo-symbols';
import { Link, useRouter, type Href } from 'expo-router';
import { useAppTheme } from '@/src/theme/AppThemeProvider';
import { PasswordVisibilityButton } from '@/src/components/PasswordVisibilityButton';
import { createStyles } from './loginStyles';
import { useLoginForm } from '../hooks/useLoginForm';
import { useAuthSession } from '../session/AuthSessionProvider';
import type { AuthService } from '../types/auth';

const USE_NATIVE_DRIVER = Platform.OS !== 'web';

export function LoginScreen({ service,returnCheckout }: { service: AuthService;returnCheckout?:string }) {
  const router = useRouter();
  const { signIn } = useAuthSession();
  const { email, setEmail, password, setPassword, isLoading, feedback, feedbackType,
    setFeedback, handleLogin } = useLoginForm(service, (account) => {
      signIn(account);
      router.replace(returnCheckout&&account.role==='athlete'?(`/pagamento/retorno?checkout=${encodeURIComponent(returnCheckout)}` as Href):account.role==='owner'?'/manager':'/(tabs)');
    });
  const [showPassword, setShowPassword] = useState(false);
  const { mode, colors } = useAppTheme();
  const isDark = mode === 'dark';
  const passwordInput = useRef<TextInput>(null);
  const styles = createStyles(colors);
  const [introOpacity] = useState(() => new Animated.Value(0));
  const [logoScale] = useState(() => new Animated.Value(0.82));
  const [heroOpacity] = useState(() => new Animated.Value(0));
  const [heroTranslate] = useState(() => new Animated.Value(18));
  const [formOpacity] = useState(() => new Animated.Value(0));
  const [formTranslate] = useState(() => new Animated.Value(24));
  const [buttonScale] = useState(() => new Animated.Value(1));

  useEffect(() => {
    Animated.stagger(100, [
      Animated.parallel([
        Animated.timing(introOpacity, {
          duration: 420,
          easing: Easing.out(Easing.cubic),
          toValue: 1,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.spring(logoScale, {
          damping: 12,
          stiffness: 140,
          toValue: 1,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ]),
      Animated.parallel([
        Animated.timing(heroOpacity, {
          duration: 430,
          easing: Easing.out(Easing.cubic),
          toValue: 1,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(heroTranslate, {
          duration: 430,
          easing: Easing.out(Easing.cubic),
          toValue: 0,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ]),
      Animated.parallel([
        Animated.timing(formOpacity, {
          duration: 500,
          easing: Easing.out(Easing.cubic),
          toValue: 1,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.spring(formTranslate, {
          damping: 15,
          stiffness: 120,
          toValue: 0,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ]),
    ]).start();
  }, [formOpacity, heroOpacity, heroTranslate, introOpacity, logoScale, formTranslate]);

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.surface }]}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.keyboardView}
      >
        <View style={styles.themeAnimated}>
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
          <Animated.View
            style={[
              styles.header,
              { opacity: introOpacity, transform: [{ scale: logoScale }] },
            ]}
          >
            <Image
              accessibilityLabel="Logo Juppi"
              resizeMode="cover"
              source={require('../../../../assets/images/juppi-logo.jpeg')}
              style={styles.logoImage}
            />
            <View style={styles.brandBlock}>
              <Text style={styles.logoName}>juppi</Text>
              <Text style={styles.brandCaption}>esporte em movimento</Text>
            </View>
          </Animated.View>

          <Animated.View
            style={[
              styles.hero,
              { opacity: heroOpacity, transform: [{ translateY: heroTranslate }] },
            ]}
          >
            <View style={styles.eyebrowContainer}>
              <View style={styles.eyebrowDot} />
              <Text style={styles.eyebrow}>SEU ESPORTE, DO SEU JEITO</Text>
            </View>
            <Text style={styles.title}>Entre no Juppi</Text>
            <Text style={styles.subtitle}>
              Acesse sua conta para encontrar e reservar o próximo jogo.
            </Text>
          </Animated.View>

          <Animated.View
            style={[
              styles.formCard,
              { opacity: formOpacity, transform: [{ translateY: formTranslate }] },
            ]}
          >
            <View style={styles.fieldGroup}>
              <Text style={styles.label}>E-mail</Text>
              <View style={styles.inputWrapper}>
                <SymbolView name={{ ios: 'envelope.fill', android: 'email', web: 'email' }} size={20} tintColor={colors.primary} style={styles.inputIcon} />
                <TextInput
                  autoCapitalize="none"
                  autoComplete="email"
                  keyboardType="email-address"
                  onChangeText={(value) => {
                    setEmail(value);
                    setFeedback('');
                  }}
                  returnKeyType="next"
                  submitBehavior="submit"
                  onSubmitEditing={() => passwordInput.current?.focus()}
                  placeholder="seuemail@exemplo.com"
                  placeholderTextColor={colors.textMuted}
                  style={styles.input}
                  value={email}
                />
              </View>
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Senha</Text>
              <View style={styles.inputWrapper}>
                <SymbolView name={{ ios: 'lock.fill', android: 'lock', web: 'lock' }} size={20} tintColor={colors.primary} style={styles.inputIcon} />
                <TextInput
                  ref={passwordInput}
                  autoCapitalize="none"
                  autoComplete="password"
                  onChangeText={(value) => {
                    setPassword(value);
                    setFeedback('');
                  }}
                  returnKeyType="done"
                  submitBehavior="blurAndSubmit"
                  placeholder="Digite sua senha"
                  placeholderTextColor={colors.textMuted}
                  secureTextEntry={!showPassword}
                  style={styles.input}
                  value={password}
                />
                <PasswordVisibilityButton visible={showPassword} onToggle={() => setShowPassword((current) => !current)} animated={false} />
              </View>
            </View>

            <Pressable
              accessibilityRole="button"
              onPress={() => {
                router.push('/recover');
              }}
              style={styles.forgotButton}
            >
              <Text style={styles.forgotText}>Esqueci minha senha</Text>
            </Pressable>

            {feedback ? (
              <Text style={[styles.feedback, feedbackType === 'success' && styles.successFeedback]}>
                {feedback}
              </Text>
            ) : null}

            <Animated.View style={{ transform: [{ scale: buttonScale }] }}>
              <Pressable
                accessibilityRole="button"
                disabled={isLoading}
                onPress={handleLogin}
                onPressIn={() => {
                  Animated.spring(buttonScale, {
                    damping: 14,
                    stiffness: 260,
                    toValue: 0.97,
                    useNativeDriver: USE_NATIVE_DRIVER,
                  }).start();
                }}
                onPressOut={() => {
                  Animated.spring(buttonScale, {
                    damping: 14,
                    stiffness: 260,
                    toValue: 1,
                    useNativeDriver: USE_NATIVE_DRIVER,
                  }).start();
                }}
                style={({ pressed }) => [
                  styles.loginButton,
                  pressed && styles.loginButtonPressed,
                  isLoading && styles.loginButtonLoading,
                ]}
              >
                {isLoading ? (
                  <ActivityIndicator color={colors.background} />
                ) : (
                  <>
                    <Text style={styles.loginButtonText}>Entrar</Text>
                    <Text style={styles.loginButtonArrow}>→</Text>
                  </>
                )}
              </Pressable>
            </Animated.View>

          </Animated.View>

          <View style={styles.signUpRow}>
            <Text style={styles.signUpPrompt}>Ainda não tem uma conta?</Text>
            <Link href="./register" asChild>
              <Pressable accessibilityRole="button">
                <Text style={styles.signUpLink}>Criar conta</Text>
              </Pressable>
            </Link>
          </View>

          <Pressable accessibilityRole="button" onPress={() => router.push('/welcome')} style={{ minHeight: 44, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ color: colors.primary, fontWeight: '700' }}>Conhecer o Juppi →</Text>
          </Pressable>

          <Text style={styles.footer}>Ao entrar, você concorda com os Termos de Uso e a Política de Privacidade.</Text>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

