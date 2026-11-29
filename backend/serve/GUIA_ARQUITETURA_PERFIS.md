# Identidade e perfis do MVP

Uma conta pode ter perfis de atleta e proprietário. A autenticação e a recuperação de senha pertencem à conta compartilhada. Senhas usam Argon2id; tokens de sessão/recuperação são armazenados como hash.

Os casos de uso dependem de interfaces. Adaptadores JDBC preservam a separação entre identidade e catálogo. Serviços de domínio/aplicação não executam HTTP ou SQL; a fronteira transacional é UnidadeDeTrabalho.

Edição usa versão otimista e bloqueio do titular; desativação verifica compromissos e obrigações financeiras antes de remover o papel. O último perfil desativado encerra a conta, revogando sessões. O histórico é preservado.

CPF/CNPJ e nascimento não mudam neste fluxo. Nome/razão social do proprietário exige nova aprovação. Interesses e foto são operações próprias para preservar o contrato antigo de edição de nome. Não existem posição de jogo, nível, progressão ou repasse bancário no MVP.

Recuperação tem resposta genérica, expiração, uso único e revogação de sessões. Não retorna token por HTTP. Consulte ../../MVP_CONTRATOS.md e ../../README.md.

