# BFF — contrato inicial v1

Bases: `/api/v1/web` e `/api/v1/mobile`. Os caminhos da tabela são relativos à base escolhida.

O transporte é JSON. Sucesso: `{ data, meta: { requestId, mode: "demo" } }`. Falha: `{ error: { code, message }, meta }`. O cabeçalho `X-Request-Id` permite relacionar uma resposta ao atendimento da requisição. Os DTOs internos estão em `packages/shared/bff/src/types/api.ts`; os clientes mantêm seus modelos locais e consomem o contrato HTTP.

## Autenticação

| Método | Caminho | Entrada / saída |
| --- | --- | --- |
| POST | `/auth/login` | `{ email, password }`; web retorna `{ account, csrfToken }` e cookie; mobile retorna `{ account, accessToken, expiresAt }` |
| GET | `/auth/session` | Restaura a sessão do canal; retorna o mesmo formato do login |
| POST | `/auth/logout` | Revoga a sessão; `{ loggedOut: true }` |

No web, toda escrita exige uma origem de `WEB_ORIGINS`; escritas autenticadas também exigem `X-CSRF-Token`. O login usa validação de origem e só cria sessão para gestor/admin. O cookie nunca é incluído no JSON.

No mobile, as operações protegidas usam `Authorization: Bearer <token_demo>`. Cookie web e token mobile não são intercambiáveis. GET de catálogo e disponibilidade é público. O limite de corpo JSON é 32 KB; o login permite até 20 tentativas por minuto por endereço de rede nesta demonstração.

## Catálogo e gestor

| Método | Caminho | Acesso / resultado |
| --- | --- | --- |
| GET | `/venues` | Público; espaços ativos |
| GET | `/venues/:id` | Público; espaço ativo ou 404 |
| GET | `/venues/:id/slots?date=AAAA-MM-DD&durationHours=1` | Público; horários disponíveis; duração de 1 a 4 horas inteiras |
| GET | `/owner/venues` | Gestor; apenas seus próprios espaços, inclusive inativos |
| PATCH | `/venues/:id` | Gestor proprietário; `{ name, pricePerHour }` |
| GET | `/dashboard?date=AAAA-MM-DD` | Gestor; espaços próprios, agenda e métricas do dia |

Os valores monetários são números em reais, calculados e arredondados no servidor. `photos` contém caminhos de mídia, como `/media/football.jpg`; resolva-os contra a origem do BFF. O Vite encaminha `/api` e `/media` para o BFF.

## Reservas e favoritos

| Método | Caminho | Entrada / resultado |
| --- | --- | --- |
| POST | `/booking-drafts` | Atleta; `{ venueId, sport, date, time, durationHours }`; retorna rascunho, HTTP 201 |
| GET | `/booking-drafts/:id` | Atleta da seleção; rascunho ainda válido |
| PATCH | `/booking-drafts/:id/contact` | Atleta da seleção; `{ name, email }` |
| POST | `/booking-drafts/:id/confirm` | Atleta da seleção; `{ paymentMethod: "pix" \| "card" }`; confirmação simulada |
| GET | `/bookings` | Atleta: reservas próprias; gestor: reservas dos espaços próprios; admin: visão global |
| GET | `/bookings/:id` | Mesma regra de visibilidade da listagem |
| POST | `/bookings/:id/cancel` | Usuário com acesso à reserva; cancelamento simulado |
| POST | `/bookings/:id/review` | Atleta da reserva; `{ rating, comment }`; nota inteira de 1 a 5, após o término da partida |
| GET | `/favorites` | IDs favoritos da conta autenticada |
| POST | `/favorites/:venueId/toggle` | Alterna favorito da conta autenticada |

O cliente não controla preço, nome do espaço ou total do rascunho. Campos extras enviados pelo cliente são ignorados. A seleção bloqueia o intervalo por 15 minutos; seleções expiradas são removidas ao consultar ou operar disponibilidade/rascunhos. A repetição da confirmação devolve a mesma reserva. O cancelamento libera o intervalo.

O campo `availableToday` é um dado ilustrativo da semente. A lista de slots é a referência para a disponibilidade efetiva da demonstração. Datas e horários de negócio usam `America/Sao_Paulo`.

## Administração Juppi

| Método | Caminho | Resultado |
| --- | --- | --- |
| GET | `/admin/dashboard` | Contadores globais, arenas e perfis públicos das contas |
| GET | `/admin/venues` | Todas as arenas, ativas e inativas |
| GET | `/admin/accounts` | Contas fictícias sem senhas ou tokens |
| PATCH | `/admin/venues/:id/status` | `{ status: "active" \| "inactive" }`; somente administrador |

A desativação remove o espaço do catálogo e impede novas confirmações. Reservas existentes são preservadas. Não há exclusão de usuários, promoção de papel ou provisionamento real de administradores nesta etapa.

## Operação e erros

`GET /health` está fora das bases e informa que o BFF está ativo e o Core ainda não está conectado. `GET /media/:arquivo.jpg` serve somente as quatro imagens permitidas da demonstração; a origem das fotos está em `packages/shared/bff/assets/demo/SOURCES.md`.

| HTTP | Exemplos de códigos |
| --- | --- |
| 400 | `INVALID_INPUT`, `INVALID_DATE`, `INVALID_DURATION`, `INVALID_JSON` |
| 401 | `UNAUTHENTICATED`, `INVALID_CREDENTIALS` |
| 403 | `FORBIDDEN`, `INVALID_CSRF`, `ORIGIN_NOT_ALLOWED`, `CHANNEL_NOT_ALLOWED` |
| 404 | `VENUE_NOT_FOUND`, `BOOKING_NOT_FOUND`, `DRAFT_NOT_FOUND`, `NOT_FOUND` |
| 405 | `METHOD_NOT_ALLOWED` |
| 409 | `SLOT_UNAVAILABLE`, `BOOKING_NOT_COMPLETED`, `ALREADY_REVIEWED` |
| 413 / 415 / 429 | `PAYLOAD_TOO_LARGE`, `UNSUPPORTED_MEDIA_TYPE`, `TOO_MANY_ATTEMPTS` |
| 500 / 503 | `INTERNAL_ERROR`, `SESSION_LIMIT` |

O adaptador HTTP para a API Java existente ainda não está configurado nesta versão; sua implementação depende da URL e dos contratos reais do backend. `DATA_PROVIDER=backend` falha explicitamente na inicialização.
