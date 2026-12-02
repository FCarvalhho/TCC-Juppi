import { useState } from 'react';
import { useRouter } from 'expo-router';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { AppPage } from '@/src/components/AppPage';
import { PrimaryButton } from '@/src/components/PrimaryButton';
import { useAppTheme } from '@/src/theme/AppThemeProvider';

const slides = [
  { title: 'Seu jogo começa aqui', description: 'Encontre campos e quadras para o esporte que você ama.', image: require('../../../../assets/images/catalog/football-day.jpg') },
  { title: 'Escolha e jogue', description: 'Explore espaços, veja horários e experimente uma reserva em poucos passos.', image: require('../../../../assets/images/catalog/beach-tennis.jpg') },
];

export function WelcomeScreen() {
  const router = useRouter();
  const { colors } = useAppTheme();
  const [index, setIndex] = useState(0);
  const slide = slides[index];
  return <AppPage title="Conheça o Juppi" footer={<View style={styles.footer}>
    <PrimaryButton label={index === slides.length - 1 ? 'Começar' : 'Próximo'} onPress={() => index === slides.length - 1 ? router.push('/location-access') : setIndex(index + 1)} />
    <Pressable accessibilityRole="button" onPress={() => router.push('/location-access')} style={styles.skip}><Text style={{ color: colors.primary, fontWeight: '700' }}>Pular apresentação</Text></Pressable>
  </View>}>
    <Image source={slide.image} style={styles.image} resizeMode="cover" accessibilityLabel="Espaço esportivo ilustrativo" />
    <View style={styles.dots}>{slides.map((item, position) => <View key={item.title} style={[styles.dot, { backgroundColor: position === index ? colors.primary : colors.border }]} />)}</View>
    <Text style={[styles.title, { color: colors.text }]}>{slide.title}</Text>
    <Text style={[styles.description, { color: colors.textMuted }]}>{slide.description}</Text>
  </AppPage>;
}

const styles = StyleSheet.create({ image: { width: '100%', height: 330, borderRadius: 24 }, dots: { flexDirection: 'row', justifyContent: 'center', gap: 8, marginVertical: 25 }, dot: { width: 9, height: 9, borderRadius: 5 }, title: { fontSize: 30, fontWeight: '900', textAlign: 'center' }, description: { fontSize: 16, lineHeight: 24, textAlign: 'center', marginTop: 12 }, footer: { gap: 5 }, skip: { minHeight: 44, alignItems: 'center', justifyContent: 'center' } });
