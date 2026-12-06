# Mobile — padronização e integração preparada

## Implementado nesta etapa

Os modelos em `auth/types/auth.ts`, `catalog/types/catalog.ts` e `booking/types/booking.ts` ficam no próprio mobile, sem importações de `shared` ou do código do BFF. Eles preservam os formatos usados pelas telas e pelos serviços simulados existentes, sem mudança de dependências, SDK, rotas ou tema.

A padronização das requisições HTTP e a tradução para o backend ficam no BFF. O mobile mantém sua tipagem de apresentação e precisará de adaptadores HTTP para consumir o BFF quando essa integração for ativada.

O BFF disponibiliza o canal `/api/v1/mobile` para autenticação, catálogo, slots, seleção temporária, confirmação simulada, reservas, avaliações e favoritos. A conta administrativa não recebe acesso ao canal mobile.

## Compatibilidade de contratos

| Mobile existente | Contrato HTTP / adaptação necessária |
| --- | --- |
| `AuthAccount` | Mesmos campos; a API acrescenta `id`. O tipo mobile mantém atleta/gestor e exclui admin |
| `AuthService.login` com resultado `ok` | Adaptador deve converter sucesso/erro HTTP para `LoginResult` e salvar token via `sessionService` |
| `Venue.photos: ImageSourcePropType[]` | API retorna caminhos/URLs; converter cada entrada para `{ uri: new URL(photo, bffOrigin).href }` |
| `Venue.mapReference` | Metadado local do protótipo; não é parte do DTO de transporte |
| `Venue.status` | Campo do transporte/admin; o modelo nativo atual não depende dele |
| `BookingDraft` / `Booking` | Modelos locais compatíveis com a API de demonstração; o servidor calcula preço, nome e total |
| `BookingService.createDraft` | Enviar só `venueId`, `sport`, `date`, `time` e `durationHours`; dados de preço locais não são autoridade |
| `getById` / `getDraft` retornando `null` | Adaptador deve converter HTTP 404 em `null`, conforme o contrato nativo |
| Mocks de cadastro e OTP | O BFF ainda não expõe endpoints correspondentes; mapear a identidade da API existente antes de substituir a simulação |
| Serviços de comunicação e negócio | Permanecem protótipos locais; não possuem cobertura HTTP completa nesta entrega |

## Próxima integração

1. Obter a URL e o Swagger/OpenAPI do backend Java/Supabase que já funciona e conferir os endpoints de identidade, gestão e reservas.
2. Implementar um gateway HTTP que satisfaça `JuppiGateway`, com tradução de DTOs, erros e timeout. Mapear os endpoints reais do Core, sem presumir caminhos ou formatos.
3. Criar os adaptadores HTTP mobile para os contratos atuais e injetá-los pelas rotas, mantendo os mocks como opção explícita de desenvolvimento.
4. Encaminhar o token ao `sessionService`; em Android/iOS, usar o armazenamento seguro existente. O token atual do BFF é opaco e de demonstração, não um JWT definitivo.
5. No dispositivo físico, configurar `BFF_HOST=0.0.0.0`, usar o IP local do computador e resolver a mídia contra a mesma origem. `localhost` no celular aponta para o próprio celular.
6. Exercitar sessão expirada, falha de rede, vazio, 404, conflito 409, expiração da seleção e isolamento entre contas antes da troca de ambiente.

## Verificação

Na raiz, execute `npm run check:mobile`, `npm run test:mobile` e `npm run lint:mobile`. O mobile mantém o próprio lockfile e as versões Expo SDK 57 / React Native 0.86.3.

Esta simplificação altera apenas os três arquivos de modelos locais. O workspace do gestor continua com as abas Painel, Reservas, Espaços e Conta, sem administração Juppi no mobile. Os detalhes e os critérios de aceite estão em `packages/mobile/WORKSPACE-GESTOR.md`.

Após remover a dependência dos contratos compartilhados, a checagem TypeScript, os 13 testes mobile e o lint dos três arquivos alterados passaram na cópia de validação. O lint completo mantém 46 erros e dois avisos preexistentes, fora desses arquivos, principalmente em animações e efeitos. As dependências e o lockfile mobile foram preservados.
