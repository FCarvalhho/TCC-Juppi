import { Redirect, Tabs } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useAuthSession } from '@/src/features/auth/session/AuthSessionProvider';
import { useAppTheme } from '@/src/theme/AppThemeProvider';

export default function ManagerLayout() {
  const { account } = useAuthSession();
  const { colors } = useAppTheme();
  if (account?.role !== 'owner') return <Redirect href="/" />;
  return <Tabs screenOptions={{ headerShown: false, tabBarActiveTintColor: colors.primary, tabBarInactiveTintColor: colors.textMuted, tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border } }}>
    <Tabs.Screen name="index" options={{ title: 'Painel', tabBarIcon: ({ color }) => <SymbolView name={{ ios: 'square.grid.2x2', android: 'dashboard', web: 'dashboard' }} size={25} tintColor={color} /> }} />
    <Tabs.Screen name="bookings" options={{ title: 'Reservas', tabBarIcon: ({ color }) => <SymbolView name={{ ios: 'calendar', android: 'calendar_month', web: 'calendar_month' }} size={25} tintColor={color} /> }} />
    <Tabs.Screen name="venues" options={{ title: 'Espaços', tabBarIcon: ({ color }) => <SymbolView name={{ ios: 'sportscourt', android: 'sports_soccer', web: 'sports_soccer' }} size={25} tintColor={color} /> }} />
    <Tabs.Screen name="account" options={{ title: 'Conta', tabBarIcon: ({ color }) => <SymbolView name={{ ios: 'person.crop.circle', android: 'person', web: 'person' }} size={25} tintColor={color} /> }} />
    <Tabs.Screen name="operations" options={{href:null}}/>
  </Tabs>;
}
