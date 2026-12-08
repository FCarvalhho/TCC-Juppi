    # Codex CLI — Juppi Mobile

    ## Idioma e escopo

    - Responda em português do Brasil. Preserve em inglês código, identificadores, comandos e nomes de APIs.
    - Trabalhe apenas em `packages/mobile/`. O Backend for Frontend (BFF), o backend e o frontend web ficam fora deste escopo, inclusive quando estiverem em outro projeto ou repositório. Não altere seus arquivos sem solicitação explícita. Consulte contratos e documentação externos somente quando necessário, sem modificá-los.
    - Implemente o MVP funcional conforme os pacotes das sprints do OpenProject. O usuário também autorizou prototipar todas as telas do SportEase com mocks locais para definir a estrutura visual do Juppi; essas telas extras não ampliam automaticamente o escopo do MVP. Quando documentos, tarefas ou código divergirem em uma regra funcional, mostre o conflito ao usuário e peça uma decisão antes de implementar a parte afetada.

    ## Versões obrigatórias

    - Mantenha Expo SDK 57 (`expo ~57.0.33`) e React Native 0.86.3. O usuário escolheu essa linha de versões por estabilidade; atualizações de patch só devem ocorrer após a checagem de compatibilidade do SDK 57.
    - Antes de usar ou alterar APIs de Expo, EAS ou React Native, consulte a documentação versionada do SDK 57 em `https://docs.expo.dev/versions/v57.0.0/` e a página específica da API. Use `https://docs.expo.dev/llms.txt` como índice quando necessário.
    - Use `npx expo install <package>` para dependências do ecossistema Expo, verificando compatibilidade com o SDK 57. Evite adicionar dependências sem necessidade demonstrada.

    ## Organização do código

    - Use Expo Router para navegação. O projeto atual usa `app/` na raiz. Mantenha ali somente arquivos de rota, `_layout.tsx` e os arquivos especiais exigidos pelo Router.
    - Deixe os arquivos de rota pequenos: obtenha parâmetros de navegação e renderize uma tela importada de `src/features/<domínio>/screens/`. Não concentre interface, regras de negócio, dados simulados ou chamadas de serviço em `app/`.
    - Organize código novo em `src/features/<domínio>/` (telas, componentes específicos, hooks, serviços, tipos e mocks). Coloque componentes reutilizáveis em `src/components/`, tema e tokens visuais em `src/theme/`, e utilitários realmente compartilhados em `src/lib/`.
    - Separe apresentação, estado e acesso a dados. Componentes de interface não devem importar dados simulados diretamente; use um serviço ou adaptador com contrato tipado, substituível pela API real.
    - Para telas novas, reutilize `src/theme/palette.ts` como fonte de cores. As cores azul, laranja e azul claro vieram da logo; confirme o valor final com os mockups antes de alterar a identidade visual.
    - Use o SportEase como referência de composição e sequência de telas, adaptando textos, conteúdo e componentes ao Juppi. Preserve o laranja como marca no tema claro e o azul claro no escuro. O usuário autorizou substituir as telas existentes para seguir essa base visual.
    - O tema claro/escuro segue automaticamente a preferência do sistema pelo `AppThemeProvider` e `useColorScheme`. Use `useAppTheme` nas telas e não adicione botão de troca manual de tema.
    - O JWT recebido futuramente do BFF deve passar por `src/features/auth/session/sessionService.ts`. Em Android/iOS, persista com `expo-secure-store`. Na web, não grave JWT em `localStorage` ou `sessionStorage`; a sessão persistente requer cookie `HttpOnly`, `Secure` e `SameSite` emitido pelo BFF. Nunca registre tokens em logs nem inclua token real nos mocks.
    - Siga os padrões já existentes quando forem compatíveis com estas regras. Migre arquivos antigos apenas quando necessário para a tarefa, sem uma reorganização ampla incidental.
    - Use TypeScript estrito, nomes claros e componentes funcionais. Evite `any`, lógica duplicada e estilos ou cores definidos repetidamente nas telas.
    - Antes de cada implementação, examine os arquivos que serão afetados. Se encontrar uma estrutura, dependência, estilo ou implementação fora das regras deste guia, descreva o desvio, o impacto e a correção proposta; pergunte se deve corrigir primeiro e aguarde a decisão antes de modificar essa parte. Não faça refatoração incidental sem essa decisão.


    ## Princípios SOLID no React Native

    - Responsabilidade única: rota navega, tela apresenta, hook coordena estado e serviço acessa dados. Extraia componentes e hooks quando uma tela acumular responsabilidades; não crie abstrações vazias.
    - Aberto/fechado: acrescente variantes por composição e propriedades tipadas antes de duplicar telas ou alterar componentes compartilhados para cada caso.
    - Substituição de Liskov: qualquer implementação de um contrato de serviço deve manter os mesmos estados e resultados esperados pela tela, inclusive erros.
    - Segregação de interfaces: use contratos pequenos para cada caso de uso; não obrigue componentes a receber métodos ou dados que não usam.
    - Inversão de dependência: telas e hooks dependem de contratos tipados; mocks e futura integração com o BFF implementam esses contratos. Não importe dados simulados diretamente na interface.
    - Aplique esses princípios com simplicidade: evite camadas, classes ou padrões sem necessidade comprovada.

    ## Primeira etapa: frontend com mocks

    - Construa primeiro os fluxos mobile previstos nas tarefas do OpenProject usando dados simulados determinísticos. Não dependa do backend para exibir e testar as telas.
    - Identifique o pacote de trabalho da sprint e liste as funcionalidades mobile e os critérios de aceite aplicáveis antes de implementar. Não invente fluxos ou regras quando o pacote ou os documentos forem ambíguos; apresente a dúvida ao usuário.
    - Faça todos os fluxos desta etapa funcionarem com mocks locais, inclusive autenticação, listagens, detalhes, reservas e pagamento simulado quando previstos no pacote. Mantenha contratos tipados e um adaptador de dados para permitir a futura troca pelo BFF. Não faça chamadas ao BFF ou a serviços reais nesta etapa.
    - As telas adicionais inspiradas no SportEase são protótipos funcionais locais. Identifique claramente pagamento, verificação, chat, avisos e cadastro de gestor como simulados; não solicite dados bancários nem apresente ações como transações reais.
    - Permita exercitar caminhos de sucesso, falha, carregamento e lista vazia de forma determinística. As ações principais devem atualizar o estado simulado de modo coerente durante o uso do aplicativo.
    - Cubra também estados vazios, carregamento, erro e ações principais. Não apresente pagamentos simulados como transações reais nem conecte gateway financeiro nesta etapa.
    - Centralize cores, tipografia e espaçamentos para manter consistência visual. Preserve acessibilidade básica: rótulos, contraste, tamanho de toque e comportamento de teclado.
    - Antes de criar ou alterar telas, localize os mockups e a referência aprovada de identidade visual. Use as cores principais, tipografia, espaçamentos e componentes dessa referência por meio de tokens em `src/theme/`, tanto no tema claro quanto no escuro, se ambos forem exigidos. Não trate cores do template Expo ou paletas provisórias no código como identidade visual aprovada. Se as referências divergirem ou não definirem os valores exatos, mostre as opções e peça uma decisão antes de aplicar cores à parte afetada.

    ## Verificação e entrega

    - Antes de concluir uma tarefa, execute a verificação TypeScript (`npx tsc --noEmit`), o lint (`npm run lint`) e os testes (`npm test`). Informe qualquer verificação que não pôde ser executada; não declare que passou.
    - Para fluxos que você implementou, execute testes relevantes quando houver infraestrutura de testes. Não use aprovação visual isolada como prova de funcionamento.
    - Relate os arquivos alterados, comandos executados, resultados, limitações e o pacote de trabalho correspondente. Entregue mudanças revisáveis para a instância validadora; não declare a tarefa aprovada por conta própria.

    ## Expo Router e ambiente nativo

    - Importe navegação de `expo-router`. Mantenha componentes, hooks e serviços fora de `app/`.
    - Se `ios/` e `android/` não existirem, trate-os como diretórios gerados; configure comportamento nativo em `app.json` ou plugins, sem criá-los manualmente.
    - Ao adicionar uma biblioteca com código nativo, verifique se exige development build em vez de Expo Go.
