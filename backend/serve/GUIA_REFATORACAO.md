# Organização e verificação do MVP

O backend mantém o pacote raiz com.Juppi.serve e a entrada ServeApplication. Os módulos são identidade, catalogo, reservas, financeiro, avaliacoes e administracao.

| Camada | Responsabilidade |
|---|---|
| api e api/dto | Rotas, ator autenticado, validação de formato, requests e responses separados |
| aplicacao | Interfaces dos casos de uso e coordenação transacional |
| dominio | Modelos, enums, políticas e portas de persistência/integração |
| persistencia | JDBC parametrizado e mapeamento explícito |
| infraestrutura | Tokens, criptografia, SMTP, serviços externos e agendadores |
| config | Composição dos componentes |

Domínio/aplicação não importam Spring, SQL, controllers ou adaptadores concretos. Controllers não executam SQL. Transações usam UnidadeDeTrabalho; chamadas ao provedor ficam fora das travas locais. GiST e triggers complementam as validações e impedem sobreposição/transições inválidas.

A consulta de reservas usa ConsultarReservas. Foram retiradas as operações legadas de aprovação/rejeição de solicitação presencial: o gestor registra diretamente uma reserva confirmada. A elegibilidade de avaliação utiliza o atleta contratante; não depende de convites/participantes.

Migrations V1–V13 são históricas e imutáveis. V14 retira preparações fora do MVP com verificações que impedem descarte silencioso. Não usar repair/baseline, SQL inicial alternativo ou banco original para contornar divergências.

Execute testes/verificar.ps1 para instância PostgreSQL temporária, instalação limpa, atualização e testes HTTP. Execute testes/verificar-docker.ps1 para validar as imagens Java 21 com recursos próprios. Os resultados e limites estão em ../../MVP_RELATORIO.md; configuração e comandos completos em ../../README.md.

