import type { EsporteResponse, QuadraGerenciadaResponse } from '../../live/contracts';

/** O catálogo público retorna uma linha por modalidade, com o mesmo ID da quadra. */
export function groupCourtModalities<T extends QuadraGerenciadaResponse>(courts: T[]): T[] {
  const grouped = new Map<string, T>();
  for (const court of courts) {
    if (!court.id) continue;
    const current = grouped.get(court.id);
    const modalities: EsporteResponse[] = [...(current?.modalidades ?? [])];
    const candidates: EsporteResponse[] = [
      ...(court.modalidades ?? []),
      ...(court.esporteId != null || court.esporte ? [{ id: court.esporteId, nome: court.esporte }] : []),
    ];
    for (const sport of candidates) {
      if (sport.id == null && !sport.nome) continue;
      if (!modalities.some(item => sport.id != null && item.id === sport.id || sport.id == null && item.nome === sport.nome)) {
        modalities.push(sport);
      }
    }
    grouped.set(court.id, { ...(current ?? court), modalidades: modalities } as T);
  }
  return [...grouped.values()];
}
