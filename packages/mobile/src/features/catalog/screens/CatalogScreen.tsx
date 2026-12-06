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
import { catalogSections } from '../services/catalogFilters';
import type { CatalogService } from '../types/catalog';

export function CatalogScreen({ service, variant = 'home' }: { service: CatalogService; variant?: 'home' | 'search' }) {
  const router = useRouter();
  const { colors, mode } = useAppTheme();
  const catalog = useCatalog(service);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const activeFilters = Number(!!catalog.query.trim()) + Number(!!catalog.neighborhood.trim()) + Number(!!catalog.category)
    + Number(catalog.availableOnly) + Number(!!catalog.location) + Number(catalog.maxPrice !== null) + Number(catalog.sort !== 'recommended');
  const { featured, others } = catalogSections(catalog.loading ? [] : catalog.filtered, variant === 'home');
  const list = others;
  const showListHeading = !catalog.loading && (list.length > 0 || featured.length === 0);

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
        <View style={styles.hero}>
          {variant === 'home' && <Text style={[styles.eyebrow, { color: colors.primary }]}>SEU PRÓXIMO JOGO COMEÇA AQUI</Text>}
          <Text style={[styles.title, { color: colors.text }]}>{variant === 'home' ? 'Onde vamos jogar hoje?' : 'Encontre sua quadra'}</Text>
          <Text style={[styles.subtitle, { color: colors.textMuted }]}>Encontre a quadra certa, confira os horários e reserve.</Text>
        </View>
        <View style={styles.searchRow}>
          <View style={[styles.searchBox, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <SymbolView name={{ ios: 'magnifyingglass', android: 'search', web: 'search' }} size={21} tintColor={colors.primary} />
            <TextInput accessibilityLabel="Buscar espaços" placeholder="Arena, esporte ou cidade" placeholderTextColor={colors.textMuted}
              value={catalog.query} onChangeText={catalog.setQuery} returnKeyType="search"
              style={[styles.searchInput, { color: colors.text }]} />
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel="Abrir filtros e ordenação" onPress={() => setFiltersOpen(true)}
            style={[styles.filterButton, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <SymbolView name={{ ios: 'slider.horizontal.3', android: 'tune', web: 'tune' }} size={21} tintColor={colors.primary} />
            {activeFilters > 0 && <View style={[styles.filterBadge, { backgroundColor: colors.primary }]}><Text style={[styles.filterBadgeText, { color: colors.background }]}>{activeFilters}</Text></View>}
          </Pressable>
        </View>
        <CatalogFilters catalog={catalog} />
        {variant === 'home' && <View style={styles.quickActions}>
          <Pressable accessibilityRole="button" accessibilityLabel="Buscar quadras por data e endereço" onPress={() => router.push('/availability-search')}
            style={[styles.quickAction, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <SymbolView name={{ ios: 'calendar', android: 'event', web: 'event' }} size={22} tintColor={colors.primary} />
            <View style={styles.quickCopy}><Text style={[styles.quickTitle, { color: colors.text }]}>Buscar por data</Text><Text style={[styles.quickHint, { color: colors.textMuted }]}>Escolha dia e horário</Text></View>
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel="Explorar arenas e avaliações" onPress={() => router.push('/arenas')}
            style={[styles.quickAction, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <SymbolView name={{ ios: 'sportscourt', android: 'sports', web: 'sports' }} size={22} tintColor={colors.primary} />
            <View style={styles.quickCopy}><Text style={[styles.quickTitle, { color: colors.text }]}>Explorar arenas</Text><Text style={[styles.quickHint, { color: colors.textMuted }]}>Veja espaços e avaliações</Text></View>
          </Pressable>
        </View>}
        {!!catalog.error&&catalog.filtered.length>0&&<View style={styles.feedback}><Text accessibilityRole="alert" style={{color:colors.error}}>{catalog.error} Exibindo a última consulta.</Text><PrimaryButton secondary label="Tentar novamente" disabled={catalog.loading} onPress={()=>void catalog.reload()}/></View>}
        {!!catalog.notice&&<View style={styles.feedback}><Text accessibilityRole="alert" style={{color:colors.textMuted}}>{catalog.notice}</Text><PrimaryButton secondary label="Tentar carregar novamente" disabled={catalog.loading} onPress={()=>void catalog.reload()}/></View>}
        {!catalog.loading && <View style={styles.summaryRow}>
          <Text style={[styles.count,{color:colors.textMuted}]}>{catalog.filtered.length} {catalog.filtered.length===1?'espaço encontrado':'espaços encontrados'}{catalog.availableOnly?' com horários hoje':''}</Text>
          {activeFilters>0 && <Pressable accessibilityRole="button" onPress={catalog.clearFilters} style={styles.clearButton}><Text style={{color:colors.primary,fontWeight:'800'}}>Limpar filtros</Text></Pressable>}
        </View>}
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
        {showListHeading && <View style={styles.resultRow}>
          <View style={styles.resultText}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>{variant === 'home' ? featured.length ? 'Mais espaços' : 'Espaços' : 'Resultados'}</Text>
            <Text style={[styles.count, { color: colors.textMuted }]}>{list.length} {list.length === 1 ? 'espaço' : 'espaços'}</Text>
          </View>
        </View>}
      </>}
      ListEmptyComponent={featured.length ? null : catalog.loading ? <ActivityIndicator color={colors.primary} style={styles.loading} />
        : catalog.error ? <View style={styles.empty}>
          <Text style={{ color: colors.error }}>{catalog.error}</Text>
          <Pressable accessibilityRole="button" onPress={() => void catalog.reload()} style={styles.retry}><Text style={{ color: colors.primary, fontWeight: '700' }}>Tentar novamente</Text></Pressable>
        </View>
        : <View style={styles.empty}><Text style={[styles.emptyText, { color: colors.textMuted }]}>Nenhum espaço encontrado para esses filtros.</Text>{activeFilters>0&&<PrimaryButton secondary label="Limpar filtros" onPress={catalog.clearFilters}/>}</View>}
      ListFooterComponent={!catalog.loading && !catalog.error && catalog.filtered.length > 0 ? <View>
        {variant==='home' && activeFilters===0 && <CatalogPromo onExplore={() => {const sport=catalog.sports.find(s=>/^futebol society$/i.test(s.label))??catalog.sports.find(s=>/futebol|futsal/i.test(s.label));if(sport)catalog.setCategory(sport.value);else router.push('/(tabs)/search');}} />}
        <Text style={[styles.photoNotice, { color: colors.textMuted }]}>Espaços sem foto mostram uma imagem ilustrativa. Consulte os horários antes de reservar.</Text>
      </View> : null}
    />
    <AdvancedFilters visible={filtersOpen} onClose={() => setFiltersOpen(false)} catalog={catalog} />
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  list: { paddingHorizontal: 20, paddingBottom: 34 },
  header: { marginBottom: 8 },
  hero: { marginTop: 6 },
  eyebrow: { fontSize: 11, fontWeight: '900', letterSpacing: 1.1, marginBottom: 8 },
  title: { fontSize: 28, fontWeight: '900', letterSpacing: -0.8, lineHeight: 34 },
  subtitle: { fontSize: 14, marginTop: 7, lineHeight: 21 },
  searchRow: { flexDirection: 'row', gap: 10, marginTop: 20 },
  searchBox: { flex: 1, minWidth: 0, borderWidth: 1, borderRadius: 16, minHeight: 52, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 15, gap: 10 },
  searchInput: { flex: 1, minWidth: 0, fontSize: 15, paddingVertical: 10 },
  filterButton: { width: 52, height: 52, borderWidth: 1, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  filterBadge: { position: 'absolute', top: 3, right: 3, width: 18, height: 18, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  filterBadgeText: { fontSize: 10, fontWeight: '900' },
  quickActions: { flexDirection: 'row', gap: 10, marginTop: 14 },
  quickAction: { flex: 1, minWidth: 0, minHeight: 82, borderWidth: 1, borderRadius: 16, padding: 12, justifyContent: 'center', gap: 8 },
  quickCopy: { gap: 2 },
  quickTitle: { fontSize: 13, fontWeight: '800' },
  quickHint: { fontSize: 11, lineHeight: 15 },
  feedback: { gap: 8, marginTop: 16 },
  summaryRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginTop: 18 },
  clearButton: { minHeight: 44, justifyContent: 'center' },
  featuredSection: { marginTop: 18 },
  sectionHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 },
  sectionTitle: { fontSize: 19, fontWeight: '800' },
  sectionHint: { fontSize: 12, fontWeight: '800' },
  sectionLink: { minHeight: 44, justifyContent: 'center' },
  featuredCards: { paddingRight: 20 },
  resultRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginTop: 24, marginBottom: 14 },
  resultText: { gap: 3 },
  count: { fontSize: 12 },
  loading: { marginVertical: 28 },
  empty: { paddingVertical: 26, alignItems: 'center', gap: 10 },
  emptyText: { textAlign: 'center' },
  retry: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 14 },
  photoNotice: { fontSize: 11, lineHeight: 16, marginTop: 18, marginBottom: 10 },
});
