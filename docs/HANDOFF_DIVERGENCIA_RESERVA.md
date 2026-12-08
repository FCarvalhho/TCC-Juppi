# Passagem de contexto: horário e valor da reserva

Atualizado em 07/12/2026. Este arquivo registra a investigação para que outro chat possa continuar sem presumir que o defeito já foi corrigido.

## Pedido e estado

O usuário relatou: “quando eu escolho o horario peço a reserva e depois no resulmo e um valor e no pagamento e outra horario”. Em seguida, pediu **apenas a identificação do erro**, sem modificar o código. Depois solicitou este arquivo `.md` para outro chat entender o ocorrido.

O relato não contém data, horário, valores, quadra, captura de tela nem a identificação precisa da tela chamada “pagamento” (tela do aplicativo, acompanhamento após criar o checkout ou página hospedada do Asaas). **Não afirmar que a diferença de valor foi reproduzida.**

Branch aberta: `front-atualizacao-20261207`, commit `2c40b216eeca0d2388485a8ee136a4ac9a9e4179`. Quando conferido, esse commit também era o da `DEVELOP` remota. **Atualização posterior:** a conversão de horário foi implementada localmente no mobile, ainda sem commit. Esta análise registra a causa anterior à correção. A diferença de valor relatada continua sem reprodução.

Há mudanças locais ainda sem commit em cinco telas de modal do mobile e em `packages/mobile/src/components/FocusManagedModal.tsx`, relacionadas a outro aviso de acessibilidade. `packages/mobile/dist-check/` é uma saída gerada não versionada. Preserve essas mudanças ao trabalhar na reserva.

## O que o código confirma

1. `packages/mobile/src/features/booking/screens/SlotSelectionScreen.tsx` mostra, antes da prévia, um **total estimado** calculado com o preço do catálogo multiplicado pela duração (ou uma sessão). Ao continuar, envia data, hora e duração escolhidas para `createDraft`.
2. `packages/mobile/src/features/booking/services/createPaymentService.ts` usa `selectedStart` para obter o instante, chama `prever` no backend e grava no rascunho `preview.valorAPagar`, `preview.precoUnitario` e `preview.duracaoMinutos`. O preço do resumo vem dessa prévia, não da estimativa visual da seleção. Aplicar benefício chama `prever` novamente e altera o total do rascunho.
3. `CheckoutScreen.tsx` (“Resumo da reserva”) e `PaymentScreen.tsx` (“Pagamento”, antes do checkout) leem o mesmo rascunho salvo e exibem o mesmo `BookingSummary.tsx`. Portanto, uma diferença entre **essas duas telas sem mudança de benefício ou rascunho** não está explicada pela leitura estática; precisa de reprodução.
4. `packages/mobile/src/features/integration/domain.ts`: `slots()` e `selectedStart()` identificam a hora por `inicio.slice(11,16)`. `booking()` também monta data/hora da reserva por `start.slice(0,10)` e `start.slice(11,16)`, sem converter o instante para o fuso da arena.
5. O backend declara `DisponibilidadeResponse.inicio` como `OffsetDateTime` em `backend/serve/src/main/java/com/Juppi/serve/catalogo/api/dto/DisponibilidadeResponse.java`, enquanto `ReservaResponse.inicio` é `Instant` em `backend/serve/src/main/java/com/Juppi/serve/reservas/api/dto/ReservaResponse.java`. O mesmo instante pode chegar como `18:00-03:00` na disponibilidade e `21:00Z` na reserva. O recorte textual atual pode mostrar horas diferentes antes e depois do checkout. **Este é um defeito confirmado no tratamento do horário no front**, condicionado ao formato/offset retornado na operação concreta.
6. `createPaymentService.ts` monta o acompanhamento a partir de `booking(checkout.reserva)` e, em consultas sem checkout vinculado, de `booking(ReservaResponse)`. Assim, a apresentação após criar/consultar o pagamento pode diferir da seleção e do rascunho.
7. `packages/mobile/src/features/booking/lib/arenaSelection.ts` já converte um instante para data e hora no fuso informado com `Intl.DateTimeFormat`. É usada para pré-seleção vinda da busca, mas não em `booking()`.
8. `ReservaResponse` inclui `arenaId`, mas não inclui `fusoHorario`. O front precisa obter o fuso da arena para apresentar reservas recebidas da API, sobretudo ao abrir histórico em outro dispositivo.

## Correção local e próximos passos, sem alterar o backend

- **Aplicado localmente:** `booking()` formata o instante no fuso da arena; o checkout guarda o fuso conhecido e o histórico consulta a arena pelo ID. Sem fuso disponível, a hora é identificada como UTC. A disponibilidade ainda usa o offset retornado pela API. Validar visualmente seleção, resumo, acompanhamento e histórico no aparelho.
- **Aplicado localmente:** o fuso é preservado no rascunho e, após o checkout, associado à reserva no armazenamento do dispositivo. Para histórico em outro dispositivo, o front tenta consultar a arena por `arenaId`; se a arena não estiver acessível, mostra UTC explicitamente.
- Manter a estimativa da primeira tela explicitamente como estimativa. A prévia do backend é o valor exibido no resumo. Ao receber o checkout/reserva, comparar seu `precoTotal`, horário e duração com a prévia antes de apresentar o link externo; se houver divergência, mostrar os dados atualizados e exigir nova confirmação consciente. Analisar como tratar o checkout já criado para não iniciar cobrança duplicada.
- Não alterar backend ou banco sem autorização. Uma evolução de contrato a discutir separadamente seria incluir o fuso da arena (ou o horário local contratado com offset) em `ReservaResponse`, para permitir apresentação consistente no histórico entre dispositivos.

## Verificações necessárias antes de concluir

- Reproduzir com a data, quadra, modalidade, duração, horário selecionado, valor estimado, valor da prévia, valor da reserva e horário visto no pagamento. Registrar também se “pagamento” significa tela do app, acompanhamento ou Asaas.
- Testar um instante como `2026-12-07T18:00:00-03:00` e a mesma reserva como `2026-12-07T21:00:00Z`; ambas devem aparecer como 18:00 no fuso `America/Sao_Paulo`.
- Testar virada de dia, arena com outro fuso, cobrança por hora e por sessão, benefício, mudança de preço entre catálogo e prévia, retorno do checkout e histórico em outro dispositivo.
- Rodar `npx tsc --noEmit`, `npm run lint` e `npm test` em `packages/mobile/`, além de verificar visualmente o fluxo no aplicativo. Os testes de regressão de horário e a suíte mobile passaram (87 testes), assim como tipos e lint. A diferença relatada de valor não foi reproduzida.

## Regras do projeto relevantes

- Fluxo: Front → BFF → Back → Banco.
- Não mudar backend nem banco sem autorização do usuário.
- Preservar o template e as validações do backend.
- Mobile atende atletas e gestores; web atende gestores e administradores Juppi.
