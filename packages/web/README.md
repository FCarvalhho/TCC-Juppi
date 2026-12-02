# Juppi Web — gestores e administradores

React + Vite + TypeScript estrito + Tailwind. Use os comandos e a documentação do [README da raiz](../../README.md).

Na raiz do repositório, execute `npm ci` e `npm run dev`. O lockfile oficial de web/BFF é o `package-lock.json` da raiz.

- Gestor: visão geral, agenda com filtros, cancelamento simulado, edição dos próprios espaços e dados da conta.
- Administrador Juppi: indicadores da plataforma, busca de arenas/contas e ativação/desativação de espaços.

O web acessa o BFF por `/api/v1/web` e mantém os modelos de resposta em `src/types/api.ts`; não contém dados mock locais. O Vite encaminha `/api` e `/media` para `BFF_PROXY_TARGET`, configurado por padrão como `http://127.0.0.1:3333`.

Telas ficam em `src/features`, requisições em serviços tipados e componentes comuns em `src/components`. A identidade reutiliza a logo do mobile e os tokens azul/laranja/azul claro. O tema acompanha o sistema. A navegação usa fragmentos de URL e preserva o histórico do navegador.

A sessão usa cookie HttpOnly e CSRF em memória. Nenhum token é gravado no armazenamento do navegador. Os dados recebidos do BFF são simulados e identificados na interface.

Verificações: `npm run typecheck --workspace=web`, `npm run lint --workspace=web`, `npm test --workspace=web`, `npm run build --workspace=web`.
