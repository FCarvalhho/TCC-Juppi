# Contratos e impactos nos consumidores

Os frontends desta cópia são preservados. Este arquivo registra ajustes necessários para consumir as funcionalidades completadas no backend.

## Isolamento de execução

O backend desta cópia usa porta padrão 8082 e banco `juppi_mvp` na porta local 5434. A configuração não reutiliza o fallback antigo `postgres:5432`. Conexões são verificadas antes do Flyway e recusadas se não identificarem banco separado `juppi_mvp*` ou `juppi_test_*`. URLs de teste são fornecidas exclusivamente pela rotina isolada. Consumidores devem apontar a URL base/proxy para a porta desta cópia; contratos de cadastro/login/logout permanecem.

## Sprint 1

| Contrato anterior | Contrato atual | Ajuste do consumidor |
|---|---|---|
| GET/PUT `/api/v1/usuarios/eu/atleta` com dados pessoais e versão | Campos anteriores preservados; acrescenta `fotoUrl` e `esporteIds` | Campos novos são opcionais para telas antigas. |
| PUT atleta altera nome/versão | Mantido sem efeitos sobre foto ou interesses | Continuar enviando nome e versão lida. |
| Sem edição de interesses | PUT `/api/v1/usuarios/eu/atleta/interesses` com `esporteIds` e `versao` | Lista vazia remove interesses; IDs devem existir no catálogo; usar nova versão da resposta. |
| Sem upload de foto | PUT `/api/v1/usuarios/eu/atleta/foto?versao=N`, multipart com parte `foto` | PNG/JPEG até 2 MB; resposta é perfil atualizado. |
| Sem consulta/remoção de foto | GET/DELETE `/api/v1/usuarios/eu/atleta/foto`, DELETE com `versao` | Foto exige Bearer do próprio titular; carregar via requisição autenticada e URL de objeto no cliente, sem torná-la pública. |
| Sem recuperação | POST `/api/v1/autenticacao/recuperar-senha` com `email` | 202 e mensagem genérica para conta existente ou inexistente; nunca retorna token. |
| Sem redefinição | POST `/api/v1/autenticacao/redefinir-senha` com `token` e `senha` | 204 invalida todas as sessões anteriores; voltar ao login. Token chega apenas pelo e-mail e só pode ser usado uma vez. |

A validade do token é configuração técnica (`JUPPI_RECUPERACAO_MINUTOS`, padrão 30); não é janela de cancelamento de reserva. Configure SMTP e URL segura do formulário para envio externo. Sem SMTP, a API preserva a mensagem genérica, revoga o token não entregue e registra falha, sem expor conta, destinatário ou segredo em logs. Testes locais de SMTP usam servidor simulado; não comprovam entrega em caixa externa.

## Sprint 2

- Quadra: campos antigos mantidos; `unidadeCobranca` ausente equivale a `POR_HORA`. Enviar `precoHora` positivo nesse modelo. Para `POR_SESSAO`, enviar `precoSessao` positivo e `duracaoSessaoMinutos` inteiro positivo, sem `precoHora`. Iluminação e cobertura ausentes equivalem a falso. Respostas acrescentam `iluminada`, `unidadeCobranca`, `precoUnitario` e `duracaoSessaoMinutos`; `precoHora` é nulo para sessão.
- Grade pública acrescenta unidade e duração em minutos. Cada item representa uma hora ou uma sessão completa conforme o cadastro; nenhuma mudança automática de preço é aplicada a reservas anteriores.
- Busca pública aceita `unidadeCobranca`; valida todo o intervalo consultado. Filtros de preço sem unidade mantêm a interpretação anterior, por hora. Sem filtro de preço/unidade, os resultados identificam a unidade de cada espaço. Sessões só aparecem para um intervalo com a duração cadastrada; por hora exige horas inteiras.
- GET autenticado `/api/v1/localizacao/geocodificar?endereco=...`: lista de candidatos com endereço formatado, latitude, longitude e fuso quando fornecido pelo serviço. O consumidor apresenta candidatos e usa a escolha do usuário ao cadastrar a arena. Não há escolha automática do primeiro endereço.
- Configurar `JUPPI_GEOAPIFY_API_KEY` no `.env` do backend e reiniciar. Sem chave ou com falha externa, 503 com mensagem genérica. O cliente pode continuar com coordenadas informadas manualmente; GPS e sua permissão pertencem ao dispositivo.

Referência do contrato externo: [Geoapify Forward Geocoding](https://apidocs.geoapify.com/docs/geocoding/forward-geocoding/). A chave fica somente no servidor. A integração externa ficará para depois da criação da conta, conforme autorização do usuário; os testes usam um servidor local.

## Sprint 3 — agenda e cancelamento do atleta

- POST online e registro presencial aceitam `quantidadeHoras` inteiro positivo para `POR_HORA`. Ausente mantém uma hora para compatibilidade. Para sessão, omitir esse campo; o servidor calcula o término pela duração cadastrada. Preço e término não são aceitos como decisões do cliente.
- Resposta de reserva acrescenta `condicoes`: unidade, preço unitário, duração em minutos e preço integral registrados na contratação. Reservas históricas anteriores à V11 mantêm esse campo nulo.
- POST `/api/v1/reservas/online/previa` recebe os dados da reserva, sem chave de idempotência e sem bloquear o horário. Devolve preço, duração e aviso; não garante disponibilidade futura. POST de criação refaz as verificações transacionalmente e também devolve `avisoPagamento` antes de acessar o checkout externo.
- GET `/api/v1/reservas/online/{checkout}/previa-cancelamento` exige o titular e devolve permissão, percentual, valor pago, reembolso e retenção. O cancelamento efetivo recalcula no instante da operação. O frontend deverá mostrar o aviso antes de pagar e a prévia antes de cancelar; os frontends foram preservados nesta tarefa.
- Regra antiga de 24 horas/2 horas foi substituída: mais de seis horas devolve integralmente; seis horas exatas ou menos, antes do início, devolve metade; início/falta não gera reembolso. R$ 30,01 pagos geram R$ 15,01 de devolução na regra de metade.
- Recebimentos acrescentam `valorReembolso`, `valorDevolvido` e `valorRetido`. `REEMBOLSADO` representa a obrigação de devolução concluída, que pode ser parcial. O valor bruto original permanece em `valor`. Apenas estornos `DONE` são conciliados como devolvidos.

## Cancelamento da arena, remarcação e benefício

- POST `/api/v1/gestao/reservas/{reserva}/cancelar-online`: proprietário vinculado; body `motivo`, `percentualBeneficio` e `validadeSemanas`. Somente online confirmada, antes do início. Até seis horas antes, inclusive, percentual de 25 a 100 é obrigatório. Validade de 1 a 4 semanas, padrão 4; percentual não tem padrão inventado.
- GET `/api/v1/reservas/{reserva}/cancelamento-arena`: somente atleta contratante ou proprietário; devolve responsável, motivo, instante, prazo da escolha, decisão e eventual nova reserva.
- POST `/api/v1/reservas/{reserva}/cancelamento-arena/reembolso`: atleta escolhe devolução integral do valor efetivamente pago. A escolha é persistida; a conciliação financeira é assíncrona. Sem escolha em sete dias, o sistema solicita devolução integral automaticamente.
- POST `/api/v1/reservas/{reserva}/cancelamento-arena/remarcar`: body `quadraId` e `inicio`. A opção e o novo horário são escolhidos juntos, dentro dos sete dias. Mesma arena/modalidade/duração; outra quadra é permitida. Revalida intervalo completo e preserva valor pago, sem cobrança/diferença de preço. Remarcação e reembolso são mutuamente exclusivos.
- GET `/api/v1/usuarios/eu/beneficios`: benefícios do próprio atleta, paginados, com percentual, validade e reserva retida/consumida. A nova partida deve começar até o vencimento; pode terminar depois. Benefício é separado da remarcação, de uso único e sem acumulação.
- Para usar, envie apenas um `beneficioId` na prévia/criação online. A prévia acrescenta `precoIntegral`, `desconto` e `valorAPagar`. O percentual incide sobre o preço integral da nova locação. O backend retém o benefício durante o pagamento e o consome somente na confirmação; expiração/cancelamento pendente libera a retenção.
- Com 100%, `metodo` pode ser omitido e o backend confirma sem provedor/cobrança. A resposta identifica `ambiente=BENEFICIO`; remarcação usa `CREDITO_REMARCACAO`. Essas respostas não têm URL de pagamento. Os demais checkouts continuam `ASAAS_SANDBOX`.
- Cancelamento pelo atleta após confirmação mantém o benefício consumido; devolve somente dinheiro efetivamente pago conforme a janela comercial. Se a arena cancelar, restaura o benefício original com percentual/vencimento originais. Eventual novo compensatório é concedido separadamente.
- Resposta de reserva acrescenta `beneficioId`, `percentualBeneficio` e `remarcadaDeId`, permitindo rastrear o contrato sem confundir desconto com nova cobrança.

## Conclusão, ausência e avaliações

- POST `/api/v1/gestao/reservas/{reserva}/concluir` e `/ausencia`: proprietário vinculado, somente após término de reserva confirmada; retorno é a reserva atualizada. Repetir o mesmo encerramento não duplica evento. Não permite trocar conclusão por ausência ou vice-versa.
- POST `/api/v1/avaliacoes`: atleta contratante; body `reservaId`, `nota` inteira de 1 a 5 e `comentario` opcional até 2000 caracteres. Exige conclusão registrada, uma avaliação por reserva/atleta. Duplicação, inclusive concorrente, retorna 409. Ausência não libera avaliação.
- GET público `/api/v1/catalogo/arenas/{arena}/avaliacoes` ou `/quadras/{quadra}/avaliacoes`: lista paginada de notas/comentários; não expõe CPF, e-mail ou dados pessoais do autor.
- GET público `/api/v1/catalogo/arenas/{arena}/reputacao` ou `/quadras/{quadra}/reputacao`: `media` e `quantidadeAvaliacoes`. Sem notas, média é nula e quantidade é zero. Recursos devem estar disponíveis no catálogo público.
- Dinheiro presencial pode ser quitado integralmente também após conclusão/ausência, preservando a pendência até o recebimento e sem duplicar pagamento.

## Retirada de contratos fora do MVP

As rotas de aprovação/rejeição de solicitação presencial antiga foram removidas. Novas presenciais são registradas confirmadas diretamente pelo gestor; o atleta não solicita bloqueio gratuito. GETs de reservas foram preservados, assim como POST `/api/v1/reservas` com recusa explícita desse bloqueio. Estados e percentuais históricos permanecem apenas nos registros anteriores.

O esquema ativo não contém rateios, transações financeiras legadas, convite/participantes terceiros, posição/nível, capacidade, repasse, múltiplos gestores ou tokens de um fluxo de verificação de e-mail não implementado. A avaliação usa diretamente o atleta contratante. O login mantém autenticação própria; recuperação por e-mail continua incluída.
