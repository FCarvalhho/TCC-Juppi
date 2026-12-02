import { workspaceFactory } from '@/src/features/integration/services';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import 'react-native-reanimated';
import { Animated } from 'react-native';
import { AppThemeProvider, useAppTheme } from '@/src/theme/AppThemeProvider';
import { AuthSessionProvider, useAuthSession } from '@/src/features/auth/session/AuthSessionProvider';
import { BusinessWorkspaceProvider } from '@/src/features/business/providers/BusinessWorkspaceProvider';

export { ErrorBoundary } from 'expo-router';

export const unstable_settings = {
  anchor: 'index',
};

export default function RootLayout() {
  return <AppThemeProvider><AuthSessionProvider><BusinessWorkspaceProvider serviceFactory={workspaceFactory}><AppNavigation /></BusinessWorkspaceProvider></AuthSessionProvider></AppThemeProvider>;
}

function AppNavigation() {
  const { mode, colors, transitionOpacity } = useAppTheme();
  const { account } = useAuthSession();

  return (
    <ThemeProvider value={mode === 'dark' ? DarkTheme : DefaultTheme}>
      <Animated.View style={{ flex: 1, opacity: transitionOpacity }}>
      <Stack screenOptions={{
        headerShown: false,
        headerStyle: { backgroundColor: colors.background },
        headerTintColor: colors.text,
        contentStyle: { backgroundColor: colors.background },
      }}>
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="welcome" />
        <Stack.Screen name="recover" />
        <Stack.Screen name="pagamento/retorno" />
        <Stack.Screen name="location-access" />
        <Stack.Screen name="register/index" options={{ headerShown: false }} />
        <Stack.Protected guard={account?.role==='athlete'}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="venue/[id]" /><Stack.Screen name="arena/[id]" /><Stack.Screen name="arena/[id]/reviews" /><Stack.Screen name="arenas" /><Stack.Screen name="availability-search" />
          <Stack.Screen name="venue/[id]/slots" />
          <Stack.Screen name="venue/[id]/reviews" />
          <Stack.Screen name="booking/checkout" />
          <Stack.Screen name="booking/payment" />
          <Stack.Screen name="booking/policy" />
          <Stack.Screen name="booking/confirmation/[id]" />
          <Stack.Screen name="booking/review/[id]" />
        </Stack.Protected>
        <Stack.Protected guard={!!account}><Stack.Screen name="account/[section]" /></Stack.Protected>
        <Stack.Protected guard={account?.role === 'owner'}>
          <Stack.Screen name="manager" />
          <Stack.Screen name="business/index" />
          <Stack.Screen name="business/setup" />
          <Stack.Screen name="business/submit" />
          <Stack.Screen name="business/dashboard" />
        </Stack.Protected>
      </Stack>
      </Animated.View>
    </ThemeProvider>
  );
}
