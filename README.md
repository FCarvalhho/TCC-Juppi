# TCC-Juppi

Plataforma Juppi: aplicativo de atletas e gestores, web para gestores e administradores, BFF Node.js/TypeScript e Core Java/Spring Boot.

## Estrutura

```text
backend/serve/          Código do Core Java/Spring Boot
packages/shared/       Área do serviço comum ao web e ao mobile
  bff/                 Serviço BFF Node.js/TypeScript; adaptador demo em memória
packages/web/          React + Vite + Tailwind; gestor e administrador Juppi
packages/mobile/       Expo SDK 57 / React Native 0.86.3; fluxos locais com mocks
docs/                  Decisão de arquitetura, rotas e integração mobile
```

## Iniciar pelo VS Code

Abra `Juppi.code-workspace` no VS Code. Na primeira vez, execute a tarefa **Juppi: preparar dependências** por **Ctrl+Shift+P → Tasks: Run Task**. Depois, **Ctrl+Shift+B** inicia o backend e os serviços locais do Compose, BFF, web e Expo.

Para usar o backend no servidor, escolha **Juppi: iniciar interfaces**, que inicia BFF/web/mobile sem Docker. **Ctrl+C** encerra os processos do terminal; a tarefa **Juppi: parar backend e Supabase** para os contêineres preservando o banco.

Comandos equivalentes: `npm run setup`, `npm run dev:all` ou `npm run dev:clients`. O Expo usa a porta **8082** para deixar **8081** com o Java. Veja o [guia de desenvolvimento](docs/development.md).

## Executar BFF e web

Use Node.js 24 LTS, versão 24.12 ou superior dentro da linha 24, e npm 11.

Na raiz do repositório:

```bash
npm ci
npm run dev
```

- Web: http://localhost:5173
- BFF: http://127.0.0.1:3333
- Saúde: http://127.0.0.1:3333/health

As portas são fixas. Encerre processos antigos nessas portas antes de iniciar. `Ctrl+C` encerra os processos iniciados pelo comando de desenvolvimento.

Para iniciar separadamente, use `npm run dev:bff` e `npm run dev:web`. A configuração padrão já funciona sem arquivos `.env`. Se necessário, copie `packages/shared/bff/.env.example` e `packages/web/.env.example` para `.env` nos respectivos diretórios.

O BFF é um único serviço HTTP destinado ao web e ao mobile, organizado em `packages/shared/bff`. A pasta `shared` não é um pacote de código importado pelos aplicativos: cada cliente mantém seus modelos locais e acessa o BFF por HTTP.

O backend Java/Spring Boot com Supabase já está em funcionamento, conforme informado pelo responsável pelo projeto. A conexão desta implementação do BFF com essa API ainda precisa ser configurada a partir da URL e dos contratos reais. O web usa a API de demonstração do BFF; os fluxos mobile continuam com mocks locais.

## Contas fictícias

| Acesso | E-mail | Senha de demonstração |
| --- | --- | --- |
| Web — gestor | anfitriao@juppi.demo | Juppi123 |
| Web — administrador Juppi | admin@juppi.demo | Juppi123 |
| Mobile — atleta, API preparada | atleta@juppi.demo | Juppi123 |
| Outro gestor, para testar isolamento | outro-gestor@juppi.demo | Juppi123 |

O web aceita gestores e administradores. O canal mobile aceita atletas e gestores. Administradores acessam exclusivamente o web.

Os dados são fictícios e reiniciam com o BFF. A confirmação de reserva e o pagamento são simulados. O BFF recusa `NODE_ENV=production` e provedores diferentes de `mock` enquanto a integração real estiver pendente.

## Verificações

```bash
npm run typecheck
npm run lint
npm test
npm run build
```

Os comandos acima verificam BFF e web, conforme os scripts de cada pacote. Os testes HTTP do BFF abrem portas locais temporárias.

O mobile mantém sua instalação e seu lockfile próprios para preservar as versões do Expo:

```bash
cd packages/mobile
npm ci
npx tsc --noEmit
npm run lint
npm test
npm start
```

Os tipos nativos ficam no próprio mobile, sem importações de código de `shared` ou do BFF. Nenhuma dependência de Expo foi atualizada nesta etapa.

## Documentação

- [Decisão de arquitetura do BFF](docs/architecture-bff.md)
- [Rotas e contratos do BFF](docs/bff-api.md)
- [Padronização e próximos passos do mobile](docs/mobile-integration.md)

O ambiente Docker existente do Core/PostgreSQL/Supabase continua definido em `docker-compose.yml`. Ele não é necessário para a demonstração BFF/web. Esta entrega ainda não implementa a comunicação BFF → Core nem persistência em PostgreSQL.
