# Shared — BFF comum do Juppi

`shared` organiza o serviço usado pelo web e pelo mobile:

```text
shared/
  bff/       Serviço HTTP Node.js/TypeScript destinado aos dois clientes
    src/     Rotas, validação, sessões, tipos internos e integração com o backend
```

`@juppi/bff` é o workspace executável dentro desta pasta. A pasta `shared` não possui manifesto npm nem biblioteca de código para os clientes importarem. Os tipos de cada aplicativo permanecem locais.

O BFF oferece os canais `/api/v1/web` e `/api/v1/mobile` e concentra a validação de entrada, as permissões do canal e a adaptação das requisições/respostas. O fluxo de integração é web/mobile → BFF → backend Java/Spring Boot com Supabase. O backend continua responsável pelas regras de negócio, autorização e persistência.

Na raiz do repositório, use `npm ci` e `npm run dev`. Para iniciar apenas o BFF: `npm run dev:bff`. Os comandos por workspace continuam válidos, como `npm test --workspace=@juppi/bff`.

O web já usa a API de demonstração. O adaptador HTTP do BFF para a API Java existente ainda não está configurado; a integração HTTP do mobile também está pendente. O mobile mantém seus mocks locais nesta etapa.
