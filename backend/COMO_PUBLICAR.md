# Publicar somente a atualizacao do backend

Esta copia foi criada a partir da branch remota DEVELOP. A branch de trabalho e feature/backend-mvp-20261129. O codigo foi copiado do backend MVP local, preservando a pasta original e suas configuracoes privadas.

O repositorio remoto ja possui frontend. Esta atualizacao preserva esses arquivos e nao inclui alteracoes de packages nem de supabase. A copia de trabalho usa sparse checkout para exibir apenas backend, infraestrutura e arquivos da raiz. O frontend local do MVP nao foi copiado.

## Arquivos incluidos

- backend: fontes Java, testes, migrations, Wrapper Gradle, Dockerfile e guias.
- infraestrutura/tunel-asaas: proxy e tunel do webhook.
- docker-compose.yml: PostgreSQL e API do MVP; tunel opcional.
- .env.exemplo: modelo publico sem credenciais.
- .gitignore e .gitattributes: exclusoes locais e finais de linha.
- Guias do backend MVP na raiz.

Os arquivos .env, caches .gradle, build, dependencias e evidencias geradas nao sao enviados. O frontend que ja existe no historico do Git permanece no repositorio. Nao use git rm --cached em packages para esta atualizacao, pois isso prepararia sua remocao do repositorio.

## Conferir antes de publicar

Abra o PowerShell na raiz da sua copia clonada do repositorio, onde fica docker-compose.yml:

```powershell
git branch --show-current
git diff --cached --stat
git diff --cached --name-only -- packages supabase README.md
```

O ultimo comando deve retornar vazio. Antes de um commit, confira os arquivos selecionados. Se o commit ja tiver sido criado, use git diff origin/DEVELOP...HEAD --stat para revisar a alteracao completa. O README principal do repositorio foi preservado; a documentacao do backend esta em backend/README.md e nos guias do MVP.

## Autor, commit e push

Caso ainda nao tenha um commit local, defina sua identidade de autor neste repositorio, usando seu nome e o e-mail que deseja associar aos commits. Pode usar o e-mail privado noreply informado nas configuracoes do GitHub. Os exemplos abaixo sao campos para substituir; nao informe senha nem token nesses valores. Se o commit ja estiver pronto, execute apenas o push.

```powershell
git config user.name 'SEU NOME'
git config user.email 'SEU EMAIL DE COMMIT DO GITHUB'
git commit -m 'Atualiza backend do MVP e infraestrutura Docker'
git push -u origin feature/backend-mvp-20261129
```

Se o Git solicitar autenticacao, utilize a conta GitHub com permissao no repositorio. A identidade do commit nao substitui a autenticacao do GitHub.

No GitHub, abra um Pull Request com base DEVELOP e compare feature/backend-mvp-20261129. Apos revisar e integrar, abra outro Pull Request de DEVELOP para MAIN. Os nomes dessas branches sao em maiusculas.

## Executar a copia pelo Docker

O build de verificacao nao inicia o backend nem conecta no banco de desenvolvimento. Para executar depois, copie .env.exemplo para .env somente se esse arquivo ainda nao existir e configure uma senha local. O arquivo de exemplo nao contem suas chaves e senhas.

O Compose usa o projeto juppi-mvp, como a copia original. Para continuar executando o ambiente atual, mantenha os comandos Docker na pasta original do MVP. Executar o Compose nesta copia sem mudar o nome do projeto gerencia o mesmo projeto Docker; isso nao e necessario para publicar o codigo no Git.

Preserve uma copia do trabalho local antes de atualizar outra pasta. Os arquivos .env e o banco de dados nao sao incluidos no versionamento do codigo.
