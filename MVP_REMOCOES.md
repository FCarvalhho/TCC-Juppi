# Retirada das estruturas fora do MVP

Atualizado em 14/11/2026. As dependências foram analisadas antes da exclusão. A V14 foi aplicada em banco limpo e no teste de evolução. As migrations anteriores não foram alteradas.

| Estrutura | Resultado e preservação do MVP |
|---|---|
| Pagamentos/rateios/transações/reembolsos da V1 | Tabelas, funções e enums exclusivos retirados. Permanecem os checkouts, recebimentos integrais, conciliação e auditoria da V6. |
| Sinal da arena | Configuração retirada. Percentual da reserva foi renomeado para percentual_pagamento_contratado: 100 online e 0 antecipado no presencial. Percentuais de registros antigos permanecem como histórico. Novas reservas online legadas são recusadas. |
| Participantes/convites | Tabela, enum e inclusão automática retirados. A avaliação usa diretamente reserva.atleta_id, mantendo o contratante elegível sem preparação para times/rateio. |
| Posição, nível e progressão | Campos de atleta/interesses e enum retirados; interesses por modalidade e foto permanecem. |
| Repasse bancário | Identificador de repasse retirado; documento, titularidade e aprovação permanecem. |
| Capacidade/vagas | Campo de capacidade retirado; cada reserva ocupa exclusivamente o espaço e o intervalo. |
| Múltiplos gestores | Tabela sem uso retirada. A autorização mantém o proprietário vinculado à arena. |
| Imagens de arena/quadra sem serviço/requisito | Tabelas retiradas. Foto de atleta do RF001 permanece. |
| Verificação de e-mail sem fluxo | Tabela de tokens e exigência configurável de login retiradas. Recuperação de senha por e-mail permanece. Marcadores cadastrais históricos são preservados. |
| Solicitação presencial antiga | Aprovação/rejeição retiradas da API; estados históricos preservados. Nova presencial já nasce confirmada por registro autorizado. |
| Busca SQL antiga | Função anterior retirada; busca atual considera unidade, duração e intervalo completo. |
| Kong e ZIP antigo | Configuração Supabase Auth/PostgREST e backend.zip retirados. Supabase futuro continua apenas como PostgreSQL gerenciado. |
| Chat/torneio | Não existem no esquema final nem há serviços/rotas dessas funcionalidades no backend MVP. |

A V14 recusa evolução quando essas tabelas contêm dados ou quando campos futuros têm valores específicos. Não apaga dados financeiros legados silenciosamente. O teste de atualização comprova a recusa e a preservação de um pagamento fictício criado no banco dedicado.

O inventário automatizado exige exatamente 30 tabelas de negócio e nenhuma referência ativa às estruturas retiradas. O histórico Flyway permanece; encontrar um CREATE antigo em uma migration histórica não significa que essa tabela permaneça após executar a sequência completa.

Nenhum arquivo dos frontends foi alterado. Nenhuma alteração foi aplicada ao banco original ou a outras cópias. Os resultados executáveis e eventuais limites estão em MVP_RELATORIO.md.

