# Relatório da adequação do backend ao MVP

Atualização: 14/11/2026. Diretório autorizado: TCC-Juppi-MVP. As demais cópias, o banco original e os 63 arquivos dos frontends foram preservados.

## Situação da entrega

O escopo funcional do backend está implementado. A verificação local final aprovou 106 testes unitários e 78 de integração, sem falhas ou testes ignorados, incluindo instalação limpa, atualização e inventário do esquema final. A verificação Docker também foi aprovada em 14/11/2026: build e execução com Java 21 LTS, API e PostgreSQL saudáveis e V1–V14 aplicadas em banco temporário próprio.

A integração Geoapify foi preparada para a chave posterior, conforme autorização. SMTP e Asaas externos dependem das configurações locais e não foram apresentados como testes reais realizados nesta cópia. Nenhuma operação financeira real foi executada.

## Requisitos e evidências

| Requisito | Situação | Implementação e evidência |
|---|---|---|
| RF001 atleta | Implementado e validado automaticamente | Identidade, perfil, idade, foto privada e interesses; IdentidadeMvpIntegrationTest e PerfisCrudIntegrationTest. |
| RF002 proprietário | Implementado e validado automaticamente | Cadastro/edição, titularidade, reaprovação e desativação; PerfisCrudIntegrationTest. |
| RF026 recuperação | Implementado e validado localmente | Tokens com hash, prazo, uso único, concorrência, revogação de sessões e falha de envio; IdentidadeMvpIntegrationTest e EnvioRecuperacaoSmtpTest. SMTP externo não configurado/validado. |
| RF003 catálogo | Implementado e validado automaticamente | Ciclo de vida, modalidades, iluminação e cobrança por hora/sessão; CatalogoCrudIntegrationTest, CobrancaEspacoTest. |
| RF021 administração | Implementado e validado automaticamente | Aprovações/permissões e bootstrap por configuração; ApiIntegrationTest e AdministradorInicialIntegrationTest. |
| RF004 localização | Implementado; chave externa posterior autorizada | Adaptador Geoapify com candidatos e validação de coordenadas; GeoapifyCoordenadasTest usa HTTP local. Sem chave responde 503, sem coordenada fictícia. GPS é responsabilidade do dispositivo. |
| RF005 filtros | Implementado e validado automaticamente | Modalidade, bairro, raio, preço/unidade e intervalo completo; testes de catálogo e busca SQL. |
| RF006 agenda | Implementado e validado automaticamente | Horas inteiras/sessão, preço contratado, funcionamento, fuso e concorrência; testes de agenda, catálogo e pagamentos. |
| RF018 pagamento online | Implementado e validado com simulações | Checkout integral, idempotência, webhook autenticado, confirmação pelo backend, prazo e pagamento tardio; PagamentosOnlineIntegrationTest e AsaasSandboxGatewayTest. Sem chamada ao Asaas externo nesta adequação. |
| RF019 presencial | Implementado e validado automaticamente | Gestor vinculado, cliente opcional, início imediato/agendado, sem retroatividade e conflito; ApiIntegrationTest e ServicoPresenciaisTest. |
| RF020 dinheiro | Implementado e validado automaticamente | Quitação integral, inclusive após término, idempotência e auditoria; testes de presenciais/tratamento. |
| RF022 cancelamento da arena | Implementado e validado automaticamente | Antes do início, escolha em sete dias, liberação e reembolso automático; TratamentoReservasIntegrationTest. |
| RF023 remarcação | Implementado e validado automaticamente | Equivalência, troca de espaço, preço preservado e crédito exclusivo do pagamento original; testes de remarcação/concorrência. |
| RF024 benefício | Implementado e validado automaticamente | 25–100%, 1–4 semanas, preço integral da nova locação, retenção/consumo/restauração e confirmação de 100% sem gateway; BeneficioReservaTest e testes de tratamento. |
| RF025 conclusão/ausência | Implementado e validado automaticamente | Proprietário vinculado, após término e estados finais; testes de tratamento, repetição e permissões. |
| RF007 reputação | Implementado e validado automaticamente | Nota 1–5, comentário, contratante concluído, avaliação única, concorrência e média/quantidade públicas; testes de tratamento. |

## Banco e versionamento

A instalação limpa executa V1–V14, sem repair, baseline ou SQL inicial paralelo. O teste de evolução cria dados nas versões V1/V4, avança até V13 e valida a proteção contra retirada com um pagamento legado fictício. A atualização é recusada sem apagar esse dado. Após remover somente a massa de teste criada para essa verificação, a evolução até V14 preserva usuários, sessões, reservas, ocupações e seus valores históricos.

Não existe migração automática para dados de rateio, participantes terceiros, imagens sem serviço, múltiplos gestores ou campos futuros preenchidos. A V14 interrompe a atualização nesses casos; exige migração específica. Isso evita declarar compatibilidade indiscriminada com um banco antigo.

| Versões | Relação com o trabalho |
|---|---|
| V1–V8 | Histórico anterior preservado; contém a base original e suas evoluções. |
| V9 | Sprint 1: identidade, foto e suporte à recuperação. |
| V10 | Sprint 2: iluminação, cobrança por hora/sessão e busca. |
| V11 | Sprint 3: duração contratada e reembolso parcial. |
| V12 | Sprint 3: cancelamento da arena, remarcação e benefício. |
| V13 | Sprint 3: conclusão/ausência e avaliação. |
| V14 | Retirada das estruturas que não pertencem ao MVP, após substituir dependências. |

O esquema final contém exatamente 30 tabelas de negócio, mais flyway_schema_history. EscopoMvpIntegrationTest confere a lista completa, a ausência dos campos retirados e a inexistência de referências de funções às estruturas eliminadas.

## Evidências da execução final

Comando: testes/verificar.ps1, com JDK 26 executando compilação limitada a Java 21 e PostgreSQL 18.6 temporário. Resultado: check e bootJar aprovados.

Execução final local: 30bbd1286abd46f1859831b7de48796a.

Os XMLs/HTMLs, históricos Flyway e resultados ficam em:

backend/serve/build/ambiente-integracao/30bbd1286abd46f1859831b7de48796a/resultados

As evidências estruturadas e os hashes finais são registrados em MVP_EVIDENCIAS_FINAIS.json. Os hashes iniciais permanecem em MVP_EVIDENCIAS_INICIAIS.json.

Os testes HTTP inicializam a aplicação real e um PostgreSQL real separado. O gateway financeiro é simulado; os contratos HTTP de Asaas e Geoapify usam servidor local. SMTP foi verificado com servidor local simulado. Preparações de passagem do tempo nos testes alteram somente o banco juppi_test_* e não constituem operações de produção.

Docker: verificação aprovada pelo script testes/verificar-docker.ps1, executado pelo usuário em 14/11/2026. A imagem foi compilada com Temurin 21 JDK, executando test e bootJar, e iniciou com OpenJDK Temurin 21.0.13 LTS. API e PostgreSQL ficaram saudáveis; os endpoints de saúde, catálogo e OpenAPI responderam, com seis modalidades iniciais e 14 migrations bem-sucedidas no Flyway. Os arquivos resultado.json, java.txt, flyway.csv e backend.log foram conferidos em:

backend/serve/build/docker-verificacao/juppi-mvp-teste-8cf0248f0d07

A saída do Compose enviada pelo usuário confirmou a remoção dos dois contêineres, da rede e do volume temporários ao final. Serviços externos permaneceram desativados. Esta verificação comprova build, inicialização e consultas básicas em Java 21; os cenários funcionais completos são cobertos pela execução de integração local descrita acima. As incompatibilidades anteriores de PowerShell 5.1 e CRLF do gradlew foram corrigidas.

## Arquitetura, contratos e limites

Domínio/aplicação permanecem sem dependência de transporte, JDBC ou Spring. Controllers usam DTOs separados, os serviços dependem de portas e a composição fica em config. Os testes de arquitetura verificam essas fronteiras. A prevenção de sobreposição usa transações, travas e restrição GiST; valores e identidades contratados são preservados.

Essa evidência não é certificação de ausência de defeitos, teste de carga de produção ou teste de usabilidade. As interfaces não foram modificadas. Elas precisam consumir os novos DTOs/rotas e apresentar as prévias/avisos definidos em MVP_CONTRATOS.md.

Apenas configurações e validações externas identificadas permanecem pendentes. Não há implementação de chat, torneio, rateio, sinal, assinaturas, anúncios, loja, posições, progressão ou venda de vagas no backend MVP. Consulte MVP_REMOCOES.md para o detalhamento.

