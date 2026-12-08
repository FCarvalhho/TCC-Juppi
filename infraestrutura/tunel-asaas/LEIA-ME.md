# Túnel do webhook Asaas no Docker Desktop

Este túnel pertence exclusivamente à cópia TCC-Juppi-MVP. Ele usa o backend e o PostgreSQL do projeto Compose juppi-mvp. Não cria outro banco, não apaga volumes e não altera as chaves de pagamento.

O caminho de comunicação é:

~~~text
Asaas Sandbox → Cloudflare HTTPS → tunel-asaas → proxy-webhook-asaas → backend:8082
~~~

O proxy aceita somente POST /api/v1/webhooks/asaas, com JSON de até 1 MB, e encaminha o cabeçalho asaas-access-token. As demais rotas retornam 404. O backend confere o token e processa o evento conforme suas regras. O proxy não recebe chave de API nem acessa o banco. Os dois serviços novos não publicam portas no PC.

## Primeira inicialização

Abra o Docker Desktop e aguarde o motor iniciar. Execute no PowerShell:

~~~powershell
powershell.exe -NoProfile -ExecutionPolicy RemoteSigned -File "C:\Users\Kayqu\Desktop\TCC\mvp\Juppi_Backend_MVP_Incremento1\TCC-Juppi-MVP\backend\serve\testes\iniciar-tunel-docker.ps1"
~~~

O script verifica se os contêineres juppi-mvp existentes pertencem à mesma pasta. Depois compila/inicia backend e proxy, confere a saúde da API e inicia o túnel. Não chama down e não remove o volume dos dados.

A saída inclui URL COMPLETA PARA O WEBHOOK ASAAS, já com o caminho /api/v1/webhooks/asaas. Copie esse endereço inteiro para o campo URL do Webhook no Asaas Sandbox. A mesma informação fica em backend/serve/build/tunel-asaas/estado.json.

O teste público confirma que GET na raiz é bloqueado e que uma chamada de webhook sem token é recusada pelo backend. Esse teste não registra pagamento e não comprova uma entrega autenticada pelo Asaas.

## Controle pelo Docker Desktop

1. Abra Containers e expanda juppi-mvp.
2. Mantenha db, backend e proxy-webhook-asaas em execução.
3. Use Stop no contêiner tunel-asaas para encerrar o acesso público.
4. Use Start para abrir um novo túnel.
5. Em tunel-asaas → Logs, localize o endereço HTTPS trycloudflare.com da inicialização mais recente. Acrescente /api/v1/webhooks/asaas e atualize o campo URL no Asaas.

O túnel não é reiniciado automaticamente pelo Docker. Ele também fica fora da inicialização normal por docker compose up sem o perfil tunel. Depois de criado, o contêiner permanece visível no Desktop para controle manual. Se for removido, execute novamente o script.

Para obter novamente a URL completa sem remontar o texto, pode repetir o script: quando o túnel já estiver em execução e a configuração não tiver mudado, ele é reutilizado. O arquivo estado.json só é atualizado pelo script; após Start manual, a fonte atual é o log.

## Configuração do Asaas

No Docker, a API recebe as configurações do .env da raiz do projeto. O arquivo backend/serve/.env é usado na execução nativa pelo Gradle/NetBeans, e não é carregado pelo contêiner.

Para receber eventos autenticados, configure no .env da raiz:

- JUPPI_PAGAMENTOS_HABILITADO=true.
- JUPPI_ASAAS_API_KEY com a chave do Sandbox.
- JUPPI_ASAAS_WEBHOOK_TOKEN com o mesmo token configurado no webhook, de ao menos 32 caracteres.

Depois aplique a configuração, na raiz do projeto, com docker compose up -d backend. Não use chaves de produção. Guarde os valores apenas nos arquivos locais.

A URL do webhook é o endereço público seguido de /api/v1/webhooks/asaas. JUPPI_PAGAMENTOS_URL_RETORNO é outra configuração: define a página de retorno do checkout. Não substitua essa variável pela URL do webhook.

No Asaas, mantenha a fila de sincronização do webhook ativada quando a API e o túnel estiverem disponíveis. Após mudar a URL, confira os logs de entrega no Sandbox.

## Verificação e limites

Os cinco testes HTTP do proxy podem ser executados com Node 24:

~~~powershell
node --test .\infraestrutura\tunel-asaas\proxy-webhook.test.mjs
~~~

O Dockerfile também os executa antes de produzir a imagem do proxy. Eles verificam rota/método, cabeçalhos e resposta, tamanho/tipo do corpo, backend desligado, timeout e validação da origem.

O Compose foi validado e os testes locais passaram em 23/11/2026. A validação do túnel real depende da execução do script no PC, pois o sandbox do Codex não acessa o motor Docker. Essa etapa só deve ser considerada aprovada após conferir estado.json e o resultado público. Nenhuma validação anterior do backend substitui essa execução nova.

O endereço gratuito muda a cada nova inicialização do processo do túnel e não exige conta ou domínio. Referências: [Cloudflare Quick Tunnels](https://developers.cloudflare.com/tunnel/get-started/quick-tunnels/), [imagem oficial cloudflared](https://hub.docker.com/r/cloudflare/cloudflared), [perfis Compose](https://docs.docker.com/compose/how-tos/profiles/).
