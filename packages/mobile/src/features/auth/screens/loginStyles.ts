import { StyleSheet } from 'react-native';
import type { Palette } from '@/src/theme/palette';

export function createStyles(colors: Palette) {
  return StyleSheet.create({
  safeArea: {
    backgroundColor: colors.surface,
    flex: 1,
  },
  themeAnimated: {
    flex: 1,
  },
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 22,
    paddingBottom: 30,
    width: '100%',
    maxWidth: 520,
    alignSelf: 'center',
  },
  header: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 9,
    paddingTop: 18,
  },
  logoImage: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 26,
    borderWidth: 1,
    height: 52,
    width: 52,
  },
  brandBlock: {
    flex: 1,
  },
  logoName: {
    color: colors.text,
    fontSize: 23,
    fontWeight: '800',
    letterSpacing: -1,
  },
  brandCaption: {
    color: colors.textMuted,
    fontSize: 10,
    fontWeight: '600',
    marginTop: 1,
  },
  hero: {
    marginTop: 42,
  },
  eyebrowContainer: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 7,
    marginBottom: 14,
  },
  eyebrowDot: {
    backgroundColor: colors.primary,
    borderRadius: 4,
    height: 8,
    width: 8,
  },
  eyebrow: {
    color: colors.primary,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.2,
  },
  title: {
    color: colors.text,
    fontSize: 31,
    fontWeight: '900',
    letterSpacing: -1.4,
  },
  subtitle: {
    color: colors.textMuted,
    fontSize: 15,
    lineHeight: 23,
    marginTop: 10,
    maxWidth: 310,
  },
  formCard: {
    marginTop: 27,
  },
  fieldGroup: {
    marginBottom: 17,
  },
  label: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 8,
  },
  inputWrapper: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    minHeight: 56,
    paddingHorizontal: 16,
  },
  inputIcon: {
    marginRight: 12,
    width: 20,
    height: 20,
  },
  input: {
    color: colors.text,
    flex: 1,
    fontSize: 15,
    minHeight: 54,
  },
  forgotButton: {
    alignSelf: 'flex-end',
    marginBottom: 22,
    marginTop: -3,
  },
  forgotText: {
    color: colors.primary,
    fontSize: 13,
    fontWeight: '700',
  },
  feedback: {
    color: colors.error,
    fontSize: 13,
    lineHeight: 19,
    marginBottom: 14,
  },
  successFeedback: {
    color: colors.success,
  },
  loginButton: {
    alignItems: 'center',
    backgroundColor: colors.primary,
    borderRadius: 12,
    flexDirection: 'row',
    justifyContent: 'center',
    minHeight: 56,
  },
  loginButtonPressed: {
    backgroundColor: colors.primaryPressed,
    transform: [{ scale: 0.99 }],
  },
  loginButtonLoading: {
    opacity: 0.8,
  },
  loginButtonText: {
    color: colors.background,
    fontSize: 16,
    fontWeight: '900',
  },
  loginButtonArrow: {
    color: colors.background,
    fontSize: 24,
    fontWeight: '400',
    marginLeft: 10,
    marginTop: -2,
  },
  dividerRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 10,
    marginVertical: 23,
  },
  divider: {
    backgroundColor: colors.border,
    flex: 1,
    height: 1,
  },
  dividerText: {
    color: colors.textMuted,
    fontSize: 11,
  },
  socialArea: {
    alignItems: 'center',
    gap: 7,
  },
  socialButton: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 13,
    borderWidth: 1,
    flexDirection: 'row',
    justifyContent: 'center',
    minHeight: 54,
    width: 62,
  },
  socialButtonPressed: {
    backgroundColor: colors.surfaceMuted,
  },
  googleMark: {
    color: colors.text,
    fontSize: 20,
    fontWeight: '900',
  },
  socialButtonText: {
    color: colors.text,
    fontSize: 12,
    fontWeight: '700',
  },
  signUpRow: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 30,
  },
  signUpPrompt: {
    color: colors.textMuted,
    fontSize: 13,
  },
  signUpLink: {
    color: colors.primary,
    fontSize: 13,
    fontWeight: '800',
    marginLeft: 5,
  },
  footer: {
    color: colors.textMuted,
    fontSize: 10,
    lineHeight: 15,
    marginTop: 25,
    textAlign: 'center',
  },
  });
}

