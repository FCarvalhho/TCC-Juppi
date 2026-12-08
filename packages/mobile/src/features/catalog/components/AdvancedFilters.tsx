import { FocusManagedModal } from '@/src/components/FocusManagedModal';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { PrimaryButton } from '@/src/components/PrimaryButton';
import { useAppTheme } from '@/src/theme/AppThemeProvider';
import { type CatalogSort, useCatalog } from '../hooks/useCatalog';

type Props = { visible: boolean; onClose: () => void; catalog: ReturnType<typeof useCatalog> };
const prices = [{ value: null, label: 'Qualquer preço' }, { value: 80, label: 'Até R$ 80' }, { value: 120, label: 'Até R$ 120' }, { value: 200, label: 'Até R$ 200' }] as const;
const sortOptions: { value: CatalogSort; label: string }[] = [
  { value: 'recommended', label: 'Recomendados' }, { value: 'price-low', label: 'Menor preço' },
  { value: 'price-high', label: 'Maior preço' }, { value: 'distance', label: 'Mais perto de mim' },
];

export function AdvancedFilters({ visible, onClose, catalog }: Props) {
  const { colors } = useAppTheme();
  return <FocusManagedModal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
    <View style={styles.overlay}>
      <SafeAreaView edges={['bottom']} style={[styles.sheet, { backgroundColor: colors.background }]}>
        <View style={styles.header}><Text style={[styles.title, { color: colors.text }]}>Filtros e ordenação</Text>
          <Pressable accessibilityRole="button" accessibilityLabel="Fechar filtros" onPress={onClose} style={styles.close}><Text style={{ color: colors.primary, fontSize: 23 }}>×</Text></Pressable></View>
        <ScrollView contentContainerStyle={styles.content}>
          <Text style={[styles.label, { color: colors.text }]}>Preço por hora ou sessão</Text>
          <View style={styles.options}>{prices.map((option) => <Chip key={option.label} label={option.label} selected={catalog.maxPrice === option.value} onPress={() => catalog.setMaxPrice(option.value)} />)}</View>
          <Text style={[styles.label, { color: colors.text }]}>Ordenar por</Text>
          <View style={styles.options}>{sortOptions.map((option) => <Chip key={option.value} label={option.label} disabled={option.value==='distance'&&!catalog.location} selected={catalog.sort === option.value} onPress={() => catalog.setSort(option.value)} />)}</View>
          {!catalog.location&&<Text style={[styles.hint, { color: colors.textMuted }]}>Ative sua localização no catálogo para ordenar por distância.</Text>}
          <Text style={[styles.label, { color: colors.text }]}>Disponibilidade</Text>
          <Chip label="Somente horários hoje" selected={catalog.availableOnly} onPress={() => catalog.setAvailableOnly(!catalog.availableOnly)} />
        </ScrollView>
        <View style={styles.footer}><PrimaryButton label={`Ver ${catalog.filtered.length} ${catalog.filtered.length === 1 ? 'espaço' : 'espaços'}`} onPress={onClose} /></View>
      </SafeAreaView>
    </View>
  </FocusManagedModal>;
}

function Chip({ label, selected, disabled = false, onPress }: { label: string; selected: boolean; disabled?: boolean; onPress: () => void }) {
  const { colors } = useAppTheme();
  return <Pressable accessibilityRole="button" accessibilityState={{ selected, disabled }} disabled={disabled} onPress={onPress}
    style={[styles.chip, { backgroundColor: selected ? colors.primary : colors.surface, borderColor: selected ? colors.primary : colors.border, opacity: disabled ? .5 : 1 }]}>
    <Text style={{ color: selected ? colors.background : colors.text, fontWeight: '700' }}>{label}</Text>
  </Pressable>;
}

const styles = StyleSheet.create({ overlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: '#0009' }, sheet: { maxHeight: '85%', borderTopLeftRadius: 25, borderTopRightRadius: 25 },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingTop: 14 }, title: { flex: 1, fontSize: 21, fontWeight: '900' }, close: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  content: { paddingHorizontal: 20, paddingBottom: 24 }, label: { fontSize: 17, fontWeight: '800', marginTop: 23, marginBottom: 12 }, options: { flexDirection: 'row', flexWrap: 'wrap', gap: 9 },
  chip: { alignSelf: 'flex-start', minHeight: 44, borderWidth: 1, borderRadius: 14, paddingHorizontal: 14, justifyContent: 'center' }, hint: { fontSize: 12, lineHeight: 18, marginTop: 10 }, footer: { paddingHorizontal: 20, paddingTop: 10 },
});
