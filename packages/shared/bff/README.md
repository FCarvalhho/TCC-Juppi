# Juppi BFF

Serviço HTTP único em Node.js 24 LTS / TypeScript para web e mobile, organizado em `packages/shared/bff` e separado do Core Java. Consulte [a arquitetura](../../../docs/architecture-bff.md) e [o contrato HTTP](../../../docs/bff-api.md).

Na raiz: `npm ci`, depois `npm run dev:bff`. O padrão é `127.0.0.1:3333` e `DATA_PROVIDER=mock`. As configurações ficam em `.env`, a partir de `.env.example`.

`npm test --workspace=@juppi/bff` executa os testes HTTP; `npm run typecheck --workspace=@juppi/bff` e `npm run lint --workspace=@juppi/bff` verificam o código. Não é necessário banco para a demonstração.

`src/types/api.ts` define os tipos internos de transporte, sem exportar uma biblioteca para os aplicativos. `src/app.ts` compõe o servidor e as rotas. `src/auth` gerencia sessões por canal; `src/lib` valida entradas e erros; `src/gateways` define a porta de integração e o adaptador demo. O processo nativo executa TypeScript; a checagem de tipos é feita pelo comando separado de TypeScript.

O backend Java/Supabase existente será acessado por um adaptador HTTP de `JuppiGateway`, conforme sua URL e seus contratos reais. O adaptador disponível nesta versão ainda é o de demonstração.
