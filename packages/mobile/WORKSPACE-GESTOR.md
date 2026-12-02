# Workspace mobile do gestor

Implementado em 28/11/2026 por solicitação direta do responsável pelo TCC. Escopo: gestão dos próprios espaços e reservas pelo celular, sem painel administrativo Juppi. O pacote de trabalho desta solicitação ainda não recebeu um identificador OpenProject nesta conversa.

## Acesso

Entre com `anfitriao@juppi.demo` e a senha fictícia `Juppi123`. O login encaminha o gestor automaticamente para `/manager`. O atleta mantém a navegação anterior. As rotas `/business` e `/business/dashboard` continuam funcionando como entradas para o novo painel.

O workspace tem quatro abas:

| Aba | Funcionalidades |
| --- | --- |
| Painel | Resumo de hoje/amanhã, espaços próprios, reservas confirmadas, horas reservadas e valor simulado das reservas |
| Reservas | Busca por atleta/espaço, filtros de data/status e cancelamento com confirmação |
| Espaços | Listagem própria, cadastro e edição de nome, endereço, modalidade, preço, foto ilustrativa, comodidades e descrição |
| Conta | Dados da sessão de gestor e saída da conta |

Não há contas globais, moderação, ativação de arenas da plataforma, promoção de papéis nem qualquer área administrativa no mobile. As rotas usam proteção de perfil; o adaptador de gestão também recusa atleta e administrador.

## Modo de demonstração e consistência

Esta etapa continua com mocks locais e não faz chamadas ao BFF. O gestor de demonstração começa com três espaços ilustrativos. Outros gestores acessam apenas seus próprios registros; uma conta nova começa vazia.

O catálogo nativo e o workspace usam `mockVenueStore`. O cadastro só aparece no catálogo local depois da conclusão; alterações de preço/nome passam a valer para as próximas leituras. Reservas existentes preservam os dados e o valor registrados no agendamento.

A agenda do gestor consulta o mesmo `BookingService` usado pelo atleta. Não são inventadas reservas para preencher a tela. O cancelamento é delegado a esse serviço, de modo que o horário também é liberado no fluxo de reserva do atleta. A lista começa vazia até que seja feita uma reserva local.

Os dados permanecem apenas na memória do aplicativo e reiniciam com uma recarga completa. A demonstração mobile não compartilha memória com o processo do BFF/web. Não existem pagamentos ou estornos reais nesta implementação.

Coordenadas, endereços, preços e fotos dos exemplos são ilustrativos. Novos espaços recebem coordenadas ilustrativas de São Paulo até a futura integração de geolocalização. Não há envio de fotos reais nesta etapa.

## Organização

- `app/manager/`: rotas e layout das quatro abas.
- `src/features/business/providers/BusinessWorkspaceProvider.tsx`: injeção do serviço de gestão conforme a conta conectada.
- `src/features/business/types/workspace.ts`: contrato tipado, separado da apresentação.
- `src/features/business/services/mockOwnerWorkspaceService.ts`: adaptador local com escopo por e-mail da conta fictícia.
- `src/features/business/hooks/useWorkspaceResource.ts`: carregamento ao focar a tela, repetição após falha e descarte de respostas antigas.
- `src/features/business/components/`: estrutura visual, estados, filtros e cartão de reserva reutilizáveis.
- `src/features/catalog/services/mockVenueStore.ts`: registros de espaços compartilhados pelos dois fluxos nativos.
- `src/features/catalog/services/catalogImages.ts`: resolução dos assets locais sem acoplar o armazenamento a módulos de imagem nativos.
- `tests/manager.test.mjs`: acesso, isolamento, cadastro/edição, consistência das reservas e estados de validação.

O antigo `BusinessService` continua como contrato dos formulários de duas etapas. O workspace fornece implementações desse contrato vinculadas ao gestor e ao espaço selecionados. Os rascunhos de edição não alteram o catálogo antes da conclusão.

## Critérios de aceite

1. Gestor autenticado entra no workspace e vê somente seus espaços/reservas.
2. Atleta conserva sua área e não obtém o serviço de gestão.
3. Administrador não recebe acesso a rotas ou serviços de gestão mobile.
4. Cadastro e edição atualizam o catálogo local depois da conclusão.
5. Filtros combinam busca, data e status; lista vazia e falha têm tratamento próprio.
6. Cancelamento confirmado atualiza a agenda e libera o horário no serviço do atleta.
7. Ao sair, as rotas protegidas deixam de estar disponíveis.
8. Tema e componentes seguem a identidade atual, com preferência clara/escura automática.

## Como exercitar

1. Entre como gestor, edite um preço ou cadastre um espaço e conclua as duas etapas.
2. Saia e entre como `atleta@juppi.demo`, senha `Juppi123`.
3. Localize o espaço no catálogo e faça uma reserva simulada para amanhã.
4. Saia e volte como gestor. Consulte a aba Reservas, experimente os filtros e cancele a reserva.
5. Volte ao atleta para conferir o estado cancelado e a disponibilidade do horário.

Para cenários automatizados, a fábrica `createMockOwnerWorkspaceFactory` aceita armazenamento vazio, serviço de reservas injetado, atraso e `scenario: 'error'`. Isso permite validar vazio, carregamento e erro sem chamadas de rede.

## Verificação

Execute os comandos no diretório `packages/mobile` com as dependências do seu lockfile instaladas:

```bash
npx tsc --noEmit
npm run lint
npm test
npx expo export --platform all
```

A checagem TypeScript e os 13 testes (nove novos e quatro existentes) passaram na cópia de validação. Os arquivos alterados passaram no lint, e os bundles Android (Hermes), iOS (Hermes) e web foram gerados com sucesso. O lint completo continua com 46 erros preexistentes e dois avisos fora dos arquivos desta entrega; a revisão de animações e efeitos não foi ampliada incidentalmente.

Os fluxos foram exercitados na prévia web do Expo em largura de 390 pixels. A geração de bundles verifica a compilação; ela não equivale a um teste em aparelho Android/iOS físico nem a uma validação acadêmica independente.

## Integração futura

O contrato `OwnerWorkspaceService` permite substituir o adaptador local por HTTP quando os endpoints de gestão do Core/BFF estiverem completos. A proteção real de propriedade e permissões pertence ao servidor; o controle de navegação do aplicativo complementa essa validação. O token deverá continuar passando pelo `sessionService` e pelo armazenamento seguro já existente.

Não houve atualização de dependências, SDK Expo, React Native, tema, BFF, web ou contratos compartilhados nesta entrega.
