# Reserva presencial do MVP

Somente o proprietário vinculado registra a reserva, que já nasce confirmada e bloqueia o espaço. Não existe solicitação gratuita antecipada pelo atleta. O cliente não precisa de conta; nome e CPF são opcionais.

POST /api/v1/gestao/arenas/{arena}/reservas-presenciais recebe quadraId, esporteId, modoInicio e, no agendado, inicio. POR_HORA aceita quantidadeHoras inteira positiva, padrão um. POR_SESSAO usa uma sessão com duração cadastrada, sem quantidadeHoras. O servidor calcula fim e preço.

No modo IMEDIATO, omita inicio: o servidor define o instante real. Não há registro retroativo. O intervalo completo deve caber no funcionamento e não pode sobrepor retenção válida ou outra reserva.

O bloqueio é separado do recebimento em dinheiro. POST /api/v1/gestao/reservas-presenciais/{reserva}/recebimento-dinheiro recebe valor integral; antes disso permanece pendente. O recebimento pode ser registrado também após conclusão/ausência, sem duplicar a quitação ou apagar histórico.

O responsável pode consultar e cancelar o registro autorizado. Conclusão e ausência são registradas após o término pelas rotas de gestão de reservas. Datas, condições contratadas, responsável e eventos permanecem no histórico.

Consulte ../../README.md para execução e ../../MVP_CONTRATOS.md para integração.

