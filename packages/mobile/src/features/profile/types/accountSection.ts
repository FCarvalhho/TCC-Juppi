export const ACCOUNT_SECTIONS = {
  benefits:{title:'Benefícios',empty:''}, profiles:{title:'Perfis e interesses',empty:''}, solutions:{title:'Reembolsos e remarcações',empty:''},
  purchases: { title: 'Compras', empty: 'Suas compras aparecerão aqui quando estiverem disponíveis.' },
  history: { title: 'Histórico', empty: 'Seu histórico de atividades aparecerá aqui.' },
  reviews: { title: 'Avaliações', empty: 'Você ainda não tem avaliações para mostrar.' },
  settings: { title: 'Configurações', empty: '' },
  edit: { title: 'Editar cadastro', empty: '' },
} as const;

export type AccountSection = keyof typeof ACCOUNT_SECTIONS;

export function isAccountSection(value: string): value is AccountSection {
  return Object.prototype.hasOwnProperty.call(ACCOUNT_SECTIONS, value);
}
