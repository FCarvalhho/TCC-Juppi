import {PrimaryButton} from '@/src/components/PrimaryButton';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { SymbolView } from 'expo-symbols';
import { ActivityIndicator, FlatList, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useAppTheme } from '@/src/theme/AppThemeProvider';
import { CatalogFilters } from '../components/CatalogFilters';
import { AdvancedFilters } from '../components/AdvancedFilters';
import { CatalogHeader } from '../components/CatalogHeader';
import { CatalogPromo } from '../components/CatalogPromo';
import { VenueCard } from '../components/VenueCard';
import { useCatalog } from '../hooks/useCatalog';
import type { CatalogService } from '../types/catalog';

export function CatalogScreen({ service, variant = 'home' }: { service: CatalogService; variant?: 'home' | 'search' }) {
  const router = useRouter();
  const { colors, mode } = useAppTheme();
  const catalog = useCatalog(service);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const hasActiveFilters = !!catalog.query.trim() || !!catalog.neighborhood.trim() || !!catalog.category || catalog.availableOnly || !!catalog.location || catalog.maxPrice !== null || catalog.sort !== 'recommended';
  const featured = variant === 'home' && !hasActiveFilters && !catalog.loading && !catalog.error
    ? catalog.filtered.filter((venue) => venue.availableToday).slice(0, 2) : [];
  const featuredIds = new Set(featured.map((venue) => venue.id));
  const list = featured.length ? catalog.filtered.filter((venue) => !featuredIds.has(venue.id)) : catalog.filtered;
  const showListHeading = list.length > 0 || featured.length === 0;

  function openVenue(id: string) {
    router.push({ pathname: '/venue/[id]', params: { id } });
  }

  return <SafeAreaView edges={['top']} style={[styles.container, { backgroundColor: colors.background }]}>
    <StatusBar style={mode === 'dark' ? 'light' : 'dark'} />
    <FlatList data={list} keyExtractor={(item) => item.id}
      contentContainerStyle={styles.list}
      renderItem={({ item }) => <VenueCard venue={item} location={catalog.location} onPress={() => openVenue(item.id)} />}
      ListHeaderComponent={<>
        <View style={styles.header}><CatalogHeader /></View>
        {variant === 'search' ? <>
          <Text style={[styles.title, { color: colors.text }]}>Encontre sua quadra</Text>
          <Text style={[styles.subtitle, { color: colors.textMuted }]}>Busque um esporte, espaço ou bairro.</Text>
        </> : <Text style={[styles.greeting, { color: colors.text }]}>Onde vamos jogar hoje?</Text>}
        <View style={[styles.searchBox, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <SymbolView name={{ ios: 'magnifyingglass', android: 'search', web: 'search' }} size={22} tintColor={colors.primary} />
          <TextInput accessibilityLabel="Buscar espaços" placeholder="Buscar espaço ou esporte" placeholderTextColor={colors.textMuted}
            value={catalog.query} onChangeText={catalog.setQuery} returnKeyType="search"
            style={[styles.searchInput, { color: colors.text }]} />
        </View>
        {featured.length > 0 && <View style={styles.featuredSection}>
          <View style={styles.sectionHeading}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Para jogar hoje</Text>
            <Pressable accessibilityRole="button" onPress={() => router.push('/(tabs)/search')} style={styles.sectionLink}>
              <Text style={[styles.sectionHint, { color: colors.primary }]}>Ver espaços  →</Text>
            </Pressable>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.featuredCards}>
            {featured.map((venue) => <VenueCard key={venue.id} variant="featured" venue={venue} location={catalog.location} onPress={() => openVenue(venue.id)} />)}
          </ScrollView>
        </View>}
        {variant === 'home' && <CatalogPromo onExplore={() => {const sport=catalog.sports.find(s=>/^futebol society$/i.test(s.label))??catalog.sports.find(s=>/futebol|futsal/i.test(s.label));if(sport)catalog.setCategory(sport.value);else router.push('/(tabs)/search');}} />}
        {!!catalog.error&&catalog.filtered.length>0&&<View style={{gap:8}}><Text accessibilityRole="alert" style={{color:colors.error}}>{catalog.error} Exibindo a última consulta.</Text><PrimaryButton secondary label="Tentar novamente" disabled={catalog.loading} onPress={()=>void catalog.reload()}/></View>}
        {!!catalog.notice&&<View style={{gap:8,marginTop:16}}><Text accessibilityRole="alert" style={{color:colors.textMuted}}>{catalog.notice}</Text><PrimaryButton secondary label="Tentar carregar novamente" disabled={catalog.loading} onPress={()=>void catalog.reload()}/></View>}
        <View style={{marginTop:16,gap:10}}><PrimaryButton secondary label="Buscar disponibilidade por data e endereço" onPress={()=>router.push('/availability-search')}/><PrimaryButton secondary label="Explorar arenas e avaliações" onPress={()=>router.push('/arenas')}/></View><CatalogFilters catalog={catalog} />
        {showListHeading && <View style={styles.resultRow}>
          <View style={styles.resultText}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>{variant === 'home' ? 'Recomendados' : 'Resultados'}</Text>
            <Text style={[styles.count, { color: colors.textMuted }]}>{list.length} {list.length === 1 ? 'espaço' : 'espaços'}</Text>
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel="Abrir filtros e ordenação" onPress={() => setFiltersOpen(true)}
            style={[styles.filterButton, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <SymbolView name={{ ios: 'slider.horizontal.3', android: 'tune', web: 'tune' }} size={20} tintColor={colors.primary} />
          </Pressable>
        </View>}
      </>}
      ListEmptyComponent={featured.length ? null : catalog.loading ? <ActivityIndicator color={colors.primary} style={styles.loading} />
        : catalog.error ? <View style={styles.empty}>
          <Text style={{ color: colors.error }}>{catalog.error}</Text>
          <Pressable accessibilityRole="button" onPress={() => void catalog.reload()} style={styles.retry}><Text style={{ color: colors.primary, fontWeight: '700' }}>Tentar novamente</Text></Pressable>
        </View>
        : <Text style={[styles.emptyText, { color: colors.textMuted }]}>Nenhum espaço encontrado. Ajuste os filtros para ver mais opções.</Text>}
      ListFooterComponent={!catalog.loading && !catalog.error ? <Text style={[styles.photoNotice, { color: colors.textMuted }]}>Espaços sem foto mostram uma imagem ilustrativa. Consulte os horários antes de reservar.</Text> : null}
    />
    <AdvancedFilters visible={filtersOpen} onClose={() => setFiltersOpen(false)} catalog={catalog} />
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  list: { paddingHorizontal: 20, paddingBottom: 30 },
  header: { marginBottom: 16 },
  greeting: { fontSize: 18, fontWeight: '800', marginBottom: 14 },
  title: { fontSize: 27, fontWeight: '800', letterSpacing: -0.7 },
  subtitle: { fontSize: 14, marginTop: 6, marginBottom: 18, lineHeight: 21 },
  searchBox: { borderWidth: 1, borderRadius: 16, minHeight: 52, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 15, gap: 10 },
  searchInput: { flex: 1, minWidth: 0, fontSize: 15, paddingVertical: 10 },
  featuredSection: { marginTop: 26 },
  sectionHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 },
  sectionTitle: { fontSize: 19, fontWeight: '800' },
  sectionHint: { fontSize: 12, fontWeight: '800' },
  sectionLink: { minHeight: 44, justifyContent: 'center' },
  featuredCards: { paddingRight: 20 },
  resultRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginTop: 28, marginBottom: 14 },
  resultText: { gap: 3 },
  filterButton: { width: 46, height: 46, borderWidth: 1, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  count: { fontSize: 12 },
  loading: { marginVertical: 28 },
  empty: { paddingVertical: 26, alignItems: 'center', gap: 10 },
  emptyText: { textAlign: 'center', paddingVertical: 28 },
  retry: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 14 },
  photoNotice: { fontSize: 11, lineHeight: 16, marginTop: 8, marginBottom: 10 },
});
