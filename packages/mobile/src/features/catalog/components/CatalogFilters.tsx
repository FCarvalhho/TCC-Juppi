import { SymbolView } from 'expo-symbols';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useAppTheme } from '@/src/theme/AppThemeProvider';
import { useCatalog } from '../hooks/useCatalog';

function sportSymbol(name:string){return /futebol|futsal/i.test(name)?{ios:'soccerball',android:'sports_soccer',web:'sports_soccer'} as const:/beach|tennis|tênis|padel/i.test(name)?{ios:'tennis.racket',android:'sports_tennis',web:'sports_tennis'} as const:{ios:'sportscourt',android:'sports',web:'sports'} as const;}
export function CatalogFilters({ catalog }: { catalog: ReturnType<typeof useCatalog> }) {
  const { colors } = useAppTheme();
  const sports=[...new Map(catalog.sports.map(sport=>[sport.value,sport])).values()];
  const categories=[{value:null,label:'Todos',icon:{ios:'square.grid.2x2',android:'grid_view',web:'grid_view'} as const},...sports.map(sport=>({...sport,icon:sportSymbol(sport.label)}))];

  return <View style={styles.container}>
    <View style={styles.filterRow}>
      <TextInput accessibilityLabel="Filtrar por bairro" placeholder="Bairro" placeholderTextColor={colors.textMuted}
        value={catalog.neighborhood} onChangeText={catalog.setNeighborhood}
        style={[styles.neighborhood, { color: colors.text, backgroundColor: colors.surface, borderColor: colors.border }]} />
      <Pressable accessibilityRole="button" accessibilityState={{ selected: catalog.availableOnly }}
        onPress={() => catalog.setAvailableOnly(!catalog.availableOnly)}
        style={[styles.availabilityButton, { borderColor: catalog.availableOnly ? colors.primary : colors.border, backgroundColor: catalog.availableOnly ? colors.surfaceMuted : colors.surface }]}>
        <Text style={[styles.availabilityText, { color: catalog.availableOnly ? colors.primary : colors.text }]}>{catalog.availableOnly ? 'Hoje ✓' : 'Hoje'}</Text>
      </Pressable>
    </View>
    <View style={styles.locationRow}>
      <Pressable accessibilityRole="button" disabled={catalog.locating}
        onPress={() => catalog.location ? catalog.clearLocation() : void catalog.useCurrentLocation()}
        style={[styles.locationButton, { backgroundColor: colors.surfaceMuted }]}>
        <Text style={[styles.locationText, { color: colors.primary }]}>{catalog.locating ? 'Localizando...' : catalog.location ? 'Remover localização' : '⌖ Usar minha localização'}</Text>
      </Pressable>
      {catalog.location && <Pressable accessibilityRole="button" accessibilityLabel="Alterar raio"
        onPress={() => catalog.setRadiusKm(catalog.radiusKm === 10 ? 25 : catalog.radiusKm === 25 ? 50 : 10)}
        style={[styles.radiusButton, { borderColor: colors.border }]}>
        <Text style={{ color: colors.text }}>{catalog.radiusKm} km ⌄</Text>
      </Pressable>}
    </View>
    {catalog.location && <Pressable accessibilityRole="button" disabled={catalog.locating}
      onPress={() => void catalog.useCurrentLocation(true)} style={styles.refreshLocation}>
      <Text style={{ color: colors.primary }}>{catalog.locating ? 'Atualizando localização...' : 'Atualizar localização'}</Text>
    </Pressable>}
    {!!catalog.locationMessage && <Text style={[styles.message, { color: colors.textMuted }]}>{catalog.locationMessage}</Text>}
    <Text style={[styles.heading, { color: colors.text }]}>Escolha seu esporte</Text>
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
      {categories.map((category) => {
        const selected = catalog.category === category.value;
        return <Pressable key={category.value ?? 'all'} accessibilityRole="button" accessibilityLabel={`Filtrar por ${category.label}`}
          accessibilityState={{ selected }} onPress={() => catalog.setCategory(category.value)} style={styles.category}>
          <View style={[styles.iconTile, { backgroundColor: selected ? colors.primary : colors.surface, borderColor: selected ? colors.primary : colors.border }]}>
            <SymbolView name={category.icon} size={28} tintColor={selected ? colors.background : colors.primary} />
          </View>
          <Text numberOfLines={2} style={[styles.categoryLabel, { color: selected ? colors.primary : colors.text }]}>{category.label}</Text>
        </Pressable>;
      })}
    </ScrollView>
  </View>;
}

const styles = StyleSheet.create({
  container: { marginTop: 16 },
  heading: { fontSize: 19, fontWeight: '800', marginTop: 20, marginBottom: 12 },
  chips: { gap: 13, paddingBottom: 14 },
  category: { width: 72, minHeight: 91, alignItems: 'center', gap: 7 },
  iconTile: { width: 58, height: 58, borderWidth: 1, borderRadius: 29, alignItems: 'center', justifyContent: 'center' },
  categoryLabel: { fontSize: 12, fontWeight: '700', lineHeight: 16, textAlign: 'center' },
  filterRow: { flexDirection: 'row', gap: 9 },
  neighborhood: { flex: 1, minWidth: 0, borderWidth: 1, borderRadius: 15, paddingHorizontal: 15, height: 48, fontSize: 14 },
  availabilityButton: { borderWidth: 1, borderRadius: 15, paddingHorizontal: 16, minWidth: 74, justifyContent: 'center', alignItems: 'center' },
  availabilityText: { fontSize: 14, fontWeight: '700' },
  locationRow: { flexDirection: 'row', gap: 9, marginTop: 11 },
  locationButton: { flex: 1, borderRadius: 14, minHeight: 44, justifyContent: 'center', alignItems: 'center' },
  locationText: { fontWeight: '700', fontSize: 13 },
  radiusButton: { borderWidth: 1, borderRadius: 14, paddingHorizontal: 13, justifyContent: 'center' },
  refreshLocation: { alignSelf: 'flex-start', minHeight: 44, justifyContent: 'center' },
  message: { fontSize: 12, marginTop: 8 },
});
