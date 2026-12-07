import type { Action, Row } from './useWorkspace';

export function adminApprovalActions(kind: 'adminOwners' | 'adminArenas', row: Row, params: Record<string, string>): Action[] {
  const situation = row.situacao;
  if (kind === 'adminOwners') {
    if (!['PENDENTE', 'APROVADA', 'REJEITADA'].includes(String(situation))) return [];
    return [
      ...(situation === 'APROVADA' ? [] : [{ id: 'aprovarProprietario', label: 'Aprovar', params }]),
      ...(situation === 'REJEITADA' ? [] : [{ id: 'rejeitarProprietario', label: 'Rejeitar', schema: 'RejeicaoProprietarioRequest', params, destructive: true }]),
    ];
  }
  if (!['RASCUNHO', 'EM_ANALISE', 'PUBLICADA', 'REJEITADA', 'SUSPENSA'].includes(String(situation))) return [];
  return [
    ...(situation === 'PUBLICADA' ? [] : [{ id: 'aprovarArena', label: 'Aprovar publicação', params }]),
    ...(situation === 'REJEITADA' ? [] : [{ id: 'rejeitarArena', label: 'Rejeitar publicação', params, destructive: true }]),
  ];
}
