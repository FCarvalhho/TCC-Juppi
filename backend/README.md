# Juppi — backend do MVP

Esta cópia contém o backend do MVP aprovado. Este guia usa caminhos e comandos relativos à raiz do repositório. O frontend existente em packages não faz parte desta atualização. A implementação usa Java 21, Spring Boot, Gradle Wrapper, JDBC, PostgreSQL e Flyway. As APIs começam em /api/v1.

## O que está no MVP

- Cadastro, login/logout, conta com perfis de atleta e proprietário, idade mínima de 18 anos para atleta, edição e desativação com proteção do histórico.
- Foto e modalidades de interesse do atleta; recuperação de senha por e-mail, com token de uso único e revogação de sessões.
- Administração e aprovação de proprietários/arenas; CRUD, pausa, reativação e exclusão lógica de arenas e espaços.
- Modalidades múltiplas, piso, cobertura, iluminação, endereço, coordenadas, fuso, horários e preço positivo por hora ou sessão.
- Geocodificação Geoapify e busca por localização, modalidade, bairro, preço e intervalo disponível.
- Reservas exclusivas por horas inteiras ou por uma sessão configurada, sem sobreposição. Preservação das condições contratadas.
- Pagamento integral online por um pagador, Pix/cartão no Asaas Sandbox; retenção de até 15 minutos e conciliação pelo backend.
- Reserva presencial registrada pelo proprietário, cliente opcional e recebimento integral em dinheiro.
- Cancelamento, reembolso integral/parcial, remarcação equivalente e benefício compensatório.
- Conclusão/ausência pelo proprietário após o término e avaliação única do atleta contratante, com reputação pública.

O esquema final tem 30 tabelas de negócio, além do histórico Flyway. Não contém chat, torneio, rateio, sinal, venda de vagas, assinaturas, loja ou anúncios. As migrations anteriores permanecem imutáveis; a V14 retira as estruturas antigas do esquema final. Consulte MVP_REMOCOES.md.

## Configuração isolada

Padrões desta cópia: API 8082 e PostgreSQL local 5434, banco juppi_mvp. O banco original não é utilizado pelos testes. A configuração recusa bancos genéricos como postgres antes de executar o Flyway.

Copie .env.exemplo para .env na raiz para o Docker e defina uma senha local. Para execução pelo NetBeans/Gradle, mantenha também o .env em backend/serve. Não sobrescreva um .env existente sem revisar os valores. Nunca compartilhe esse arquivo.

As variáveis principais são JUPPI_MVP_DB_URL, JUPPI_MVP_DB_USER, JUPPI_MVP_DB_PASSWORD e SERVER_PORT. Não reutilize a conexão do banco original.

## Docker

Com o Docker Desktop em execução, na raiz:

~~~powershell
if (-not (Test-Path -LiteralPath ".env")) { Copy-Item -LiteralPath ".env.exemplo" -Destination ".env" }
# Defina suas credenciais no .env local; o arquivo não é versionado.
docker compose up --build -d
~~~

O projeto Compose juppi-mvp usa um volume próprio e portas locais. Confira a API em http://localhost:8082/api/v1/saude e o Swagger em http://localhost:8082/swagger-ui/index.html.

Para parar mantendo os dados:

~~~powershell
docker compose down
~~~

## Túnel para o Asaas no Docker Desktop

O perfil opcional tunel adiciona proxy-webhook-asaas e tunel-asaas ao mesmo projeto juppi-mvp. A conexão pública encaminha somente POST /api/v1/webhooks/asaas; o token continua sendo validado pelo backend. Os serviços normais db e backend continuam sendo os únicos iniciados por docker compose up sem o perfil.

Para a primeira inicialização, com o Docker Desktop ligado, execute:

~~~powershell
powershell.exe -NoProfile -ExecutionPolicy RemoteSigned -File "C:\Users\Kayqu\Desktop\TCC\mvp\Juppi_Backend_MVP_Incremento1\TCC-Juppi-MVP\backend\serve\testes\iniciar-tunel-docker.ps1"
~~~

O script confere a pasta dos contêineres existentes, inicia a API e o túnel e mostra a URL completa para o webhook Asaas. A URL e o resultado das verificações ficam em backend/serve/build/tunel-asaas/estado.json. Depois use Containers → juppi-mvp → tunel-asaas → Stop/Start no Docker Desktop. A cada nova execução do túnel, consulte Logs e atualize a URL no Asaas, pois o endereço gratuito é temporário.

As configurações Asaas usadas pelos contêineres vêm do .env da raiz. Consulte [o guia do túnel](infraestrutura/tunel-asaas/LEIA-ME.md) para os detalhes e a distinção entre URL pública, token e URL de retorno do checkout.

## NetBeans ou PowerShell

Abra backend/serve como projeto Gradle e utilize o Wrapper. O bytecode e as APIs Java são limitados à versão 21, mesmo quando o build roda no JDK 26. No NetBeans, execute com o diretório de trabalho backend/serve para carregar o .env local.

Uma opção é subir apenas o PostgreSQL do MVP pelo Compose e executar a API nativamente:

~~~powershell
# Na raiz, depois de configurar o .env:
docker compose up -d db
Set-Location ".\backend\serve"
if (-not (Test-Path -LiteralPath ".env")) { Copy-Item -LiteralPath "..\..\.env" -Destination ".env" }
$env:JAVA_HOME = "C:\caminho\do\seu\jdk-21"
.\gradlew.bat bootRun
~~~

Ajuste JAVA_HOME ao JDK instalado. Não inicie também o serviço backend do Compose na mesma porta. O servidor PostgreSQL nativo pode ser utilizado com um banco e conexão exclusivos; ajuste o .env explicitamente.

## Administrador inicial

Para o primeiro administrador, configure JUPPI_ADMIN_INICIALIZAR=true, JUPPI_ADMIN_EMAIL e JUPPI_ADMIN_SENHA no ambiente local. Reinicie a API. Depois da criação, desative a inicialização e retire a senha de bootstrap do arquivo. Não existe cadastro público de administrador. O bootstrap não cria outro administrador nem troca sua senha quando já existe um.

## Integrações

- Geoapify: preencha JUPPI_GEOAPIFY_API_KEY quando criar a conta e reinicie. Sem chave, a geocodificação responde 503; busca por coordenadas permanece disponível. GPS e sua permissão pertencem ao dispositivo.
- Recuperação: configure JUPPI_SMTP_HOST, PORTA, USUARIO, SENHA, TLS, JUPPI_EMAIL_REMETENTE e JUPPI_RECUPERACAO_URL. Sem envio, a resposta HTTP continua genérica e o token não entregue é revogado. O token nunca é retornado no HTTP.
- Asaas: somente Sandbox. Configure JUPPI_PAGAMENTOS_HABILITADO=true, JUPPI_ASAAS_API_KEY, JUPPI_ASAAS_WEBHOOK_TOKEN e JUPPI_PAGAMENTOS_URL_RETORNO. O webhook é POST /api/v1/webhooks/asaas; o token deve ter ao menos 32 caracteres. Nenhuma configuração de produção foi adicionada.

Guarde as chaves apenas no .env local. Não cole valores em chats, relatórios ou repositórios.

## Verificação

A rotina abaixo cria e encerra uma instância PostgreSQL temporária própria, sem usar o .env do banco de desenvolvimento:

~~~powershell
Set-Location ".\backend\serve"
.\testes\verificar.ps1 -JavaHome "C:\caminho\do\seu\jdk-21" -PostgresBin "C:\Program Files\PostgreSQL\18\bin"
~~~

Use -Offline somente se as dependências já estiverem no cache Gradle. A rotina executa testes unitários, HTTP, concorrência, instalação limpa, atualização, integridade e empacotamento. O comando clean build também exige bancos de teste dedicados; prefira a rotina acima.

Para testar o Docker com Java 21 e volume temporário exclusivo:

~~~powershell
.\testes\verificar-docker.ps1
~~~

Se a política local bloquear scripts, execute o arquivo com powershell.exe -NoProfile -ExecutionPolicy RemoteSigned -File "caminho-completo-do-script". Essa opção vale apenas para o processo iniciado. O teste Docker desativa integrações externas e remove somente seus próprios contêineres/volume.

Os resultados ficam em backend/serve/build/ambiente-integracao e build/docker-verificacao. Consulte MVP_RELATORIO.md para as evidências e limites de validação. Para distribuir o código, exclua .env, build e .gradle.

## Arquitetura e contratos

Os módulos identidade, catalogo, reservas, financeiro, avaliacoes e administracao usam interfaces de caso de uso, serviços de aplicação, domínio, adaptadores JDBC e DTOs HTTP separados. Domínio/aplicação não dependem de Spring, SQL ou DTOs de transporte. Transações locais são curtas; chamadas financeiras externas ocorrem fora dos bloqueios do banco.

Os contratos e ajustes necessários nos consumidores estão em MVP_CONTRATOS.md. Os frontends não foram implementados ou reestruturados nesta tarefa. Supabase permanece uma possibilidade futura de PostgreSQL gerenciado, mantendo a autenticação própria; não há Supabase Auth/Kong ativo.

