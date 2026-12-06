# Modalidades e busca por texto

Disponível no backend a partir da migration V16. O frontend deve consumir estas rotas para exibir as opções e a busca. Nenhuma tela foi alterada nesta entrega.

## Regras

- O administrador cadastra modalidades globais, disponíveis para todas as arenas.
- O proprietário cadastra uma modalidade pelo nome para uma arena de sua propriedade. Ela fica disponível apenas nessa arena. Para utilizá-la em outra arena, o proprietário dessa outra arena também deve adicioná-la.
- Se o nome já for global, a API reutiliza a modalidade global sem alterar sua descrição. Se o nome já existir como local, reutiliza o identificador e cria apenas o vínculo com a arena solicitada. As descrições locais ficam separadas por arena.
- Nomes equivalentes por maiúsculas, acentos ou espaços não geram modalidades duplicadas. A grafia do primeiro cadastro é preservada.
- Se o administrador cadastrar um nome local como global, a API promove o mesmo identificador. Quadras, reservas e histórico continuam vinculados. As descrições exibidas passam a ser a descrição global fornecida pelo administrador.
- Cadastrar a modalidade não a associa automaticamente a todas as quadras. É preciso incluir o ID retornado em esporteIds no cadastro ou edição da quadra.
- Aos atletas, modalidades locais só são divulgadas quando oferecidas por quadra ativa, em arena ativa e publicada, com proprietário aprovado e conta ativa. Cadastros em análise permanecem privados.
- Cadastro global e vínculo com arena registram autor e instante no histórico. Não há renomeação, remoção ou rebaixamento de global para local nestas rotas.

## 1. Administrador: cadastrar modalidade global

Faça login com o administrador e use seu Bearer no Swagger.

POST /api/v1/administracao/modalidades

```json
{
  "nome": "Pickleball",
  "descricao": "Esporte de raquete em quadra."
}
```

Retorno 201 com id, nome, descricao e abrangencia=GLOBAL. O ID é inteiro; utilize o valor da resposta. Nome global já existente retorna 409. Nome: 2 a 50 caracteres; descrição opcional: até 150.

GET /api/v1/administracao/modalidades?nome=pickle&pagina=0

Lista para o administrador, incluindo modalidades locais. Descrições privadas de arenas não são expostas nessa lista.

## 2. Proprietário: adicionar modalidade à própria arena

Troque a autorização pelo Bearer do proprietário. Substitua {arena} pelo UUID da arena dele.

POST /api/v1/gestao/arenas/{arena}/modalidades

```json
{
  "nome": "Futebol de sabão",
  "descricao": "Modalidade oferecida neste espaço."
}
```

Retorno 200 com id, nome, descricao e abrangencia=ARENA, quando local. Repetir a mesma solicitação mantém o vínculo e a descrição já registrados, sem duplicar o histórico. A operação não edita descrição de cadastro existente.

GET /api/v1/gestao/arenas/{arena}/modalidades?nome=futebol&pagina=0

Retorna as modalidades globais e as locais disponíveis para essa arena. Arena de outro proprietário retorna 404; atleta tentando cadastrar retorna 403.

## 3. Associar à quadra

Use as rotas de quadra já existentes. Exemplo para um espaço por hora:

POST /api/v1/gestao/arenas/{arena}/quadras

```json
{
  "nome": "Espaço 1",
  "descricao": "Espaço para locação exclusiva.",
  "tipoPiso": "Sintético",
  "coberta": false,
  "iluminada": true,
  "esporteIds": [123],
  "unidadeCobranca": "POR_HORA",
  "precoHora": 100.00
}
```

123 é ilustrativo: substitua pelo ID da resposta anterior. Pode enviar vários IDs permitidos para a arena. Não envie esporteId junto com esporteIds. Edição continua em PUT /api/v1/gestao/quadras/{quadra}, enviando o cadastro completo. Remover modalidade usada em reserva ou bloqueio válido continua sujeito às proteções existentes.

## 4. Atleta: pesquisar escrevendo

Rotas públicas, sem necessidade de Bearer:

- GET /api/v1/catalogo/busca?termo=futsal&cidade=Goiania&pagina=0
- GET /api/v1/catalogo/busca?termo=nome%20da%20arena&pagina=0
- GET /api/v1/catalogo/busca?termo=futebol%20de%20sabao&pagina=0

A mesma caixa de busca pode enviar o termo para encontrar nome de arena ou modalidade oferecida. Aceita parte do nome, sem diferenciar acentos ou maiúsculas. Cidade é opcional; termo é obrigatório, até 100 caracteres. Retorna arenas com quadras ativas, mantendo os campos existentes, inclusive fotoUrl. Não confirma disponibilidade de horário: após escolher o local, consulte sua grade ou a busca de quadras disponíveis.

GET /api/v1/catalogo/modalidades?nome=sabao&pagina=0

Oferece sugestões globais e locais públicas pelo nome, com seus IDs. A lista antiga GET /api/v1/catalogo/esportes continua com o contrato id/nome e modalidades globais; para incluir locais, use a rota nova.

A busca existente GET /api/v1/catalogo/quadras-disponiveis mantém latitude, longitude, inicio, fim e demais parâmetros. Acrescente modalidade=futsal para filtrar pelo texto. Também aceita esporteId; se enviar os dois, ambos precisam corresponder à mesma modalidade. A disponibilidade é revalidada na criação da reserva.

Todas as listas novas usam pagina começando em 0, com até 50 itens por página. Nome vazio lista opções; termo vazio na busca de arenas retorna 400. Modalidade local privada não pode ser escolhida como interesse pelo atleta; quando pública, pode.

## Atualizar o backend no Docker

Na raiz do MVP, execute:

```powershell
docker compose up -d --build --no-deps backend
```

O Flyway aplica a V16 ao iniciar. Não apague volumes nem limpe o banco. As modalidades existentes permanecem globais e mantêm seus IDs. A migration interrompe a atualização se já houver nomes equivalentes por acentos/espaços/maiúsculas: nesse caso, os dados devem ser revisados preservando referências, sem união automática.

Depois abra http://localhost:8082/swagger-ui/index.html. As rotas novas só aparecem após recompilar/recriar o backend.
