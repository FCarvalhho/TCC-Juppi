import { Stack } from 'expo-router';
import { PlaceholderScreen } from '@/src/components/PlaceholderScreen';

export default function NotFoundScreen() {
  return (
    <>
      <Stack.Screen options={{ title: 'Página não encontrada' }} />
      <PlaceholderScreen title="Página não encontrada" />
    </>
  );
}

