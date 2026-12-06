# ADR 001 — BFF separado e canais web/mobile

Data: 28/11/2026. Decisão solicitada pelo responsável pelo projeto durante a implementação.

## Decisão

O BFF usa Node.js 24 LTS e TypeScript em `packages/shared/bff`, conforme a organização indicada pelo responsável pelo projeto. O Core permanece Java/Spring Boot em `backend/serve`. A escolha explícita de Node para o BFF complementa a stack registrada anteriormente na ERS e deve ser reconciliada na próxima revisão acadêmica desses documentos.

Há um único serviço BFF para web e mobile consumirem o mesmo backend Java/Spring Boot com Supabase, já em funcionamento segundo o responsável pelo projeto. `shared/bff` é o workspace de servidor `@juppi/bff`; `shared` é apenas sua pasta organizadora, sem biblioteca npm ou `src` próprio. Cada aplicativo acessa o serviço por HTTP e mantém os tipos necessários às suas telas e serviços.

O BFF centraliza a validação de entrada, o filtro dos campos aceitos e a adaptação para os contratos do backend. Seus DTOs ficam internamente em `src/types/api.ts`. Tipos TypeScript ajudam durante o desenvolvimento; a validação de uma requisição recebida ocorre em execução no BFF. O backend mantém a validação e autorização das próprias operações de negócio.

O web atende gestores de arenas e administradores da Juppi. O aplicativo mantém atletas e gestores. Não existe cadastro público de administrador nesta entrega.

```mermaid
flowchart LR
  W[Web: gestor / administrador] -->|cookie HttpOnly + CSRF| B[BFF Node / TypeScript]
  M[Mobile: atleta / gestor] -.->|Bearer: integração preparada| B
  B --> G[JuppiGateway]
  G --> D[Adaptador demo em memória]
  G -.->|adaptador HTTP pendente| J[Core Java / Spring Boot]
  J --> P[PostgreSQL / Supabase]
```

Linhas pontilhadas representam integrações ainda não implementadas. O mobile continua usando mocks locais.

## Responsabilidades

| Camada | Responsabilidade nesta entrega |
| --- | --- |
| HTTP do BFF | Rotas versionadas, validação, limites de corpo, CORS, erros e identificador de requisição |
| Sessão | Cookie no web, Bearer no mobile, expiração, logout e proteção CSRF |
| JuppiGateway | Porta tipada, compatível com implementações síncronas e assíncronas |
| MockJuppiGateway | Dados fictícios e simulação determinística das operações de negócio |
| Tipos internos do BFF | DTOs e formato das respostas HTTP, sem importação pelos aplicativos |
| Web | Apresentação, estado de tela e chamadas por serviços tipados |
| Core Java / Supabase | Regras de negócio, autorização, persistência e integridade transacional; integração com este BFF pendente |

O adaptador demo simula domínio para permitir desenvolvimento do front. Suas regras não substituem o Core. A troca pelo Core exige um adaptador HTTP e testes dos contratos efetivamente publicados pelo backend; não existe fallback silencioso para mocks.

## Acesso

- O gestor consulta reservas e edita apenas espaços vinculados ao seu identificador.
- O administrador consulta indicadores, contas e arenas e ativa/desativa espaços.
- A conta administrativa é exclusivamente fictícia e provisionada no adaptador demo.
- Dados de conta retornados pela API não contêm senha. Papéis não são aceitos do cliente durante o login.
- O servidor verifica permissões em cada operação protegida; o menu apenas reflete essas permissões.

No web, o identificador de sessão fica em cookie `HttpOnly`, `SameSite=Lax`, limitado a `/api/v1/web`; o CSRF fica em memória no cliente. Em HTTPS, o cookie também recebe `Secure`. O HTTP local é exclusivamente de desenvolvimento. JWT ou identificadores de sessão não são gravados em `localStorage` ou `sessionStorage`.

No mobile, o token demo é opaco, tem duração de oito horas e é enviado por `Authorization: Bearer`. Ele não é um JWT real. A integração futura deve passar pelo `sessionService` do aplicativo e pelo armazenamento seguro já existente.

## Limites conhecidos

O armazenamento de sessões, contas fictícias, rascunhos e reservas é apenas em memória de um processo. O bloqueio de horário demo dura 15 minutos, e a confirmação é idempotente por rascunho. A operação real requer transações e bloqueios no Core/PostgreSQL; múltiplas instâncias não compartilham estes mapas.

Cancelamento demo libera o horário sem operação financeira. A política definitiva de sinal, cobrança e estorno deve ser implementada no Core conforme as regras acadêmicas aprovadas. A integração desta versão do BFF aos serviços reais de identidade e pagamento ainda está pendente.

Não houve alteração nos documentos acadêmicos de origem nem nas dependências do Expo. A raiz organiza os workspaces `packages/shared/bff` e `packages/web`; o mobile preserva seu ciclo de instalação próprio. Não há dependência `@juppi/shared` nos clientes ou no BFF.

## Referências técnicas consultadas

- [Node.js: execução nativa de TypeScript](https://nodejs.org/api/typescript.html)
- [Vite: proxy de desenvolvimento](https://vite.dev/config/server-options#server-proxy)
- [Tailwind CSS: integração com Vite](https://tailwindcss.com/docs/installation/using-vite)
