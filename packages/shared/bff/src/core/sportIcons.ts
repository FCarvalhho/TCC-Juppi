export type SportIcon = 'target' | 'basketball' | 'tennis' | 'soccer' | 'volleyball' | 'kart' | 'paintball' | 'sports';

const normalize = (name: string) => name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('pt-BR').trim();

export function sportIcon(name: string): SportIcon {
  const value = normalize(name);
  if (/airsoft|tiro/.test(value)) return 'target';
  if (/paintball/.test(value)) return 'paintball';
  if (/kart|automobilismo|corrida de carro/.test(value)) return 'kart';
  if (/basquete/.test(value)) return 'basketball';
  if (/tenis|tennis|padel/.test(value)) return 'tennis';
  if (/volei|futevolei/.test(value)) return 'volleyball';
  if (/futebol|futsal|society/.test(value)) return 'soccer';
  return 'sports';
}

export function withSportIcons(path: string, result: unknown): unknown {
  const isModalityList = path === '/catalogo/modalidades' || path === '/administracao/modalidades'
    || /^\/gestao\/arenas\/[a-zA-Z0-9_-]+\/modalidades$/.test(path);
  if (!isModalityList || !Array.isArray(result)) return result;
  return result.map(item => {
    if (!item || typeof item !== 'object' || Array.isArray(item) || typeof item.nome !== 'string') return item;
    return { ...item, icone: sportIcon(item.nome) };
  });
}
