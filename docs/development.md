# Desenvolvimento pelo VS Code

## Primeira execução

1. Abra `Juppi.code-workspace` no VS Code, ou abra a raiz do repositório como pasta.
2. Use Node.js 24.12 ou superior dentro da linha 24 e npm 11. Para executar o backend local, tenha o Docker Desktop instalado; o Java é compilado no contêiner.
3. Pressione `Ctrl+Shift+P`, procure **Tasks: Run Task** / **Tarefas: Executar Tarefa** e escolha **Juppi: preparar dependências**. A tarefa instala BFF/web e mobile a partir de seus respectivos lockfiles. Repita depois de mudanças nas dependências.
4. Pressione **Ctrl+Shift+B** para executar **Juppi: iniciar tudo**.

O atalho verifica dependências e portas, inicia o Docker Desktop se o motor estiver desligado, executa o Compose existente e então inicia BFF, web e Expo no mesmo terminal. A primeira execução do Docker pode demorar para baixar imagens e compilar o backend. Falhas no Docker interrompem a inicialização e aparecem no terminal.

Se o backend e o Supabase estiverem em um servidor, use **Juppi: iniciar interfaces** pelo menu de tarefas. Essa opção inicia BFF, web e mobile sem levantar os serviços locais do Compose.

## Endereços e mobile

| Serviço | Endereço padrão |
| --- | --- |
| Web de gestor/admin | http://localhost:5173 |
| BFF | http://127.0.0.1:3333/health |
| Mobile / Expo | http://localhost:8082 |
| Backend Java local | http://localhost:8081 |
| Supabase Studio do Compose | http://localhost:3000 |

O Expo usa explicitamente **8082** para evitar conflito com o backend Java em **8081**. No terminal do Expo, use o QR code para abrir no dispositivo compatível, `w` para a prévia web ou `a` para Android com o ambiente de emulação configurado. O celular precisa alcançar o computador pela rede local.

As opções do BFF continuam em `packages/shared/bff/.env`. Se alterar sua porta, ajuste também `BFF_PROXY_TARGET` em `packages/web/.env`. O iniciador verifica a porta do BFF definida nesse arquivo ou no ambiente. Uma porta ocupada gera uma mensagem antes de iniciar os processos.

## Encerrar e consultar

- **Ctrl+C** no terminal encerra BFF, Vite e Expo iniciados por aquele comando, incluindo os processos filhos.
- Execute **Juppi: parar backend e Supabase** para parar os contêineres locais. Os volumes do banco são preservados.
- **Juppi: status do backend e Supabase** mostra o estado dos contêineres.
- **Juppi: logs do backend** acompanha o log Java; encerre a consulta com `Ctrl+C`.

## Comandos equivalentes na raiz

```bash
npm run setup
npm run dev:all
```

| Comando | Inicia / executa |
| --- | --- |
| `npm run dev:all` | Compose local + BFF + web + Expo |
| `npm run dev:clients` | BFF + web + Expo, sem Docker |
| `npm run dev` | BFF + web |
| `npm run dev:mobile` | Somente Expo, na porta 8082 |
| `npm run infra:up` | Backend e serviços do Compose |
| `npm run infra:stop` | Para os contêineres, preservando volumes |
| `npm run infra:status` | Estado dos contêineres |

Para trabalhar sem consultas externas do Expo, use `npm run dev:clients -- --offline`.

## Estado da integração

Essas tarefas coordenam a execução dos processos. O web continua consumindo o adaptador de demonstração do BFF, e o mobile mantém os mocks locais. A comunicação real BFF → Spring Boot depende da configuração da URL e do mapeamento dos contratos da API existente. Iniciar o backend local não ativa essa integração automaticamente.

O comando reutiliza os serviços definidos no `docker-compose.yml`; ele não cria endpoints adicionais da API Java ou do Supabase.

## Verificação da inicialização — 28/11/2026

A preparação instalou as dependências de BFF/web e mobile sem alterar os lockfiles. Os scripts passaram na checagem de sintaxe, o Compose foi validado e a configuração contém uma única tarefa padrão para `Ctrl+Shift+B`.

O comando completo iniciou backend, PostgreSQL, Kong, Studio, BFF, web e Expo. As verificações HTTP do Java, Studio, BFF, web e Metro retornaram 200. A execução duplicada foi recusada antes de iniciar novos processos. `Ctrl+C` encerrou os processos de desenvolvimento e liberou suas portas.

O Compose usa nomes de imagem e contêiner vinculados ao projeto. O Java aguarda o banco ficar saudável; o Studio escuta nas interfaces IPv4 e possui tempo inicial para a verificação de saúde. Essas correções permitem iniciar o ambiente ao lado de outras cópias paradas do projeto, desde que as portas estejam livres.

Referências: [tarefas do VS Code](https://code.visualstudio.com/docs/debugtest/tasks), [Expo CLI](https://docs.expo.dev/more/expo-cli/), [Docker Compose up](https://docs.docker.com/reference/cli/docker/compose/up/).
