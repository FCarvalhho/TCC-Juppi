# Foto principal de arenas e quadras

O MVP permite uma foto principal opcional por arena e por quadra. O envio substitui a foto anterior. O arquivo fica no PostgreSQL e persiste no volume do banco no Docker; não é necessário configurar outro serviço ou chave no `.env`.

## Ativar a versão atualizada

A migration `V15__foto_principal_arenas_quadras.sql` acrescenta campos opcionais nas tabelas existentes. As migrations V1 a V14 permanecem intactas. Não é preciso limpar ou recriar o banco.

Na raiz do MVP, reconstrua e atualize somente a API no Docker:

```powershell
docker compose up -d --build --no-deps backend
```

O Flyway aplica a V15 na inicialização da API atualizada. O frontend precisa consumir os campos e as rotas abaixo; as telas não foram modificadas nesta alteração.

## Enviar pelo Swagger

1. Entre com o proprietário em `POST /api/v1/autenticacao/login` e informe o token em **Authorize**.
2. Para uma arena, use `PUT /api/v1/gestao/arenas/{arena}/foto`.
3. Para uma quadra, use `PUT /api/v1/gestao/quadras/{quadra}/foto`.
4. Em **Try it out**, preencha o ID e selecione um arquivo no campo `foto`.
5. Execute a requisição. O corpo é `multipart/form-data`, com a parte `foto`; não envie JSON ou Base64.

São aceitos PNG e JPEG válidos de até 2 MB e até 4096 × 4096 pixels. A API confere o conteúdo real, além do tipo informado. Somente o proprietário do recurso pode enviar ou remover a foto, inclusive enquanto prepara um cadastro ainda não publicado.

Exemplo de resposta:

```json
{
  "fotoUrl": "/api/v1/catalogo/quadras/ID_DA_QUADRA/foto?versao=1",
  "fotoGestaoUrl": "/api/v1/gestao/quadras/ID_DA_QUADRA/foto?versao=1",
  "versaoFoto": 1
}
```

## Consultar e remover

| Operação | Arena | Quadra | Acesso |
| --- | --- | --- | --- |
| Consultar na gestão | `GET /api/v1/gestao/arenas/{arena}/foto` | `GET /api/v1/gestao/quadras/{quadra}/foto` | Proprietário |
| Substituir | `PUT /api/v1/gestao/arenas/{arena}/foto` | `PUT /api/v1/gestao/quadras/{quadra}/foto` | Proprietário |
| Remover | `DELETE /api/v1/gestao/arenas/{arena}/foto` | `DELETE /api/v1/gestao/quadras/{quadra}/foto` | Proprietário; retorna 204 |
| Consultar pública | `GET /api/v1/catalogo/arenas/{arena}/foto` | `GET /api/v1/catalogo/quadras/{quadra}/foto` | Público, com recurso disponível |

As consultas retornam o arquivo binário com `Content-Type: image/png` ou `image/jpeg`. Sem foto ou sem disponibilidade pública, a consulta pública responde 404. Arena pausada, excluída, suspensa ou em análise não expõe as fotos publicamente. A quadra também precisa estar ativa. O proprietário pode visualizar a foto privada antes da publicação ou enquanto o recurso estiver pausado.

## Integrar no frontend

As respostas de arena, quadra, quadra gerenciada e busca de espaços acrescentam `fotoUrl`. Todos os campos anteriores são preservados. Sem foto, o campo é `null`.

- O campo de arena aponta para a própria foto da arena; o de quadra, para a própria foto da quadra.
- Na busca `GET /api/v1/catalogo/quadras-disponiveis`, `fotoUrl` usa a foto da quadra e, quando ela não existe, a foto da arena. Sem as duas, fica `null`.
- As URLs são relativas à API. Com frontend em outra origem, use a URL base do backend, por exemplo `http://localhost:8082` + `fotoUrl`. Com proxy `/api`, mantenha a URL relativa.
- A foto pública pode ser carregada por `<img>`. A foto de gestão exige Bearer e deve ser obtida por uma requisição autenticada.
- `?versao=N` muda quando o conteúdo é substituído ou removido e reenviado. Use a URL retornada após salvar.
- Ao enviar `FormData`, deixe o navegador definir o `Content-Type` e o boundary.

Trocar ou remover a foto registra o responsável e o campo `fotoPrincipal` na auditoria do catálogo. A operação mantém a aprovação, os preços e as reservas existentes. A foto do atleta continua usando suas rotas e permissões anteriores.
