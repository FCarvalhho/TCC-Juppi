import { useState } from 'react';
import { useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { AppPage } from '@/src/components/AppPage';
import { PrimaryButton } from '@/src/components/PrimaryButton';
import { useAppTheme } from '@/src/theme/AppThemeProvider';

export function LocationAccessScreen({ requestLocation }: { requestLocation: () => Promise<boolean> }) {
  const router = useRouter();
  const { colors } = useAppTheme();
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState('');
  async function allow() {
    setLoading(true);
    try {
      if (await requestLocation()) router.replace('/register');
      else setFeedback('Não foi possível obter sua localização. Você pode continuar e buscar por bairro.');
    } finally { setLoading(false); }
  }
  return <AppPage title="Localização" footer={<View style={styles.actions}>
    <PrimaryButton label="Usar minha localização" loading={loading} onPress={() => void allow()} />
    <PrimaryButton label="Continuar sem localização" secondary onPress={() => router.replace('/register')} />
  </View>}>
    <View style={[styles.icon, { backgroundColor: colors.surfaceMuted }]}><Text style={{ color: colors.primary, fontSize: 64 }}>⌖</Text></View>
    <Text style={[styles.title, { color: colors.text }]}>Encontre espaços perto de você</Text>
    <Text style={[styles.body, { color: colors.textMuted }]}>O Juppi usa a localização do aparelho para calcular distâncias. Você também pode buscar por bairro e ativar a localização mais tarde.</Text>
    {!!feedback && <Text accessibilityRole="alert" style={{ color: colors.error, marginTop: 18 }}>{feedback}</Text>}
  </AppPage>;
}

const styles = StyleSheet.create({ icon: { height: 250, borderRadius: 25, alignItems: 'center', justifyContent: 'center', marginTop: 15 }, title: { fontSize: 29, fontWeight: '900', textAlign: 'center', marginTop: 30 }, body: { fontSize: 16, lineHeight: 24, textAlign: 'center', marginTop: 12 }, actions: { gap: 10 } });
