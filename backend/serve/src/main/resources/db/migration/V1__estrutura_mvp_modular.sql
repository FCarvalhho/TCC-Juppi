-- =====================================================================
-- JUPPI | MVP MODULAR V2 | CINCO ESQUEMAS | POSTGRESQL 15+
-- =====================================================================
-- SQL autocontido, para executar UMA VEZ em banco de dados VAZIO.
-- Sem DROP e sem dependencia de Supabase Auth.
-- FKs cruzadas e gatilhos operam no mesmo PostgreSQL e na mesma transacao.
--
-- 26 tabelas: identidade (10), catalogo (8), reservas (3),
-- financeiro (4) e avaliacoes (1).
--
-- CONTEMPLA: credenciais, sessoes, recuperacao, perfis, aprovacao de
-- estabelecimentos, latitude/longitude, quadras, agenda, reservas,
-- prevencao transacional de conflito, cobrancas, estorno e avaliacoes.
--
-- NAO SUBSTITUI O BACKEND: o Spring Boot deve autenticar, autorizar,
-- enviar emails, processar webhooks assinados do gateway, programar
-- expiracoes e executar estornos reais. O banco nao realiza PIX.
-- =====================================================================

-- A transacao da migracao e controlada pelo Flyway.
CREATE EXTENSION IF NOT EXISTS btree_gist;

-- Cinco esquemas, um banco, uma transação.
CREATE SCHEMA identidade;
COMMENT ON SCHEMA identidade IS 'Esquema identidade: usuários, login próprio, sessões, papéis, atletas e aprovação de proprietários.';
CREATE SCHEMA catalogo;
COMMENT ON SCHEMA catalogo IS 'Esquema catalogo: esportes, arenas publicadas, latitude, longitude, quadras, fotos, preços e horários.';
CREATE SCHEMA reservas;
COMMENT ON SCHEMA reservas IS 'Esquema reservas: marcações, participantes, expiração do checkout e bloqueio de horários conflitantes.';
CREATE SCHEMA financeiro;
COMMENT ON SCHEMA financeiro IS 'Esquema financeiro: depósito, divisão de cotas, transações de gateway e limites de estorno.';
CREATE SCHEMA avaliacoes;
COMMENT ON SCHEMA avaliacoes IS 'Esquema avaliacoes: notas de partidas concluídas e visão de reputação das arenas.';

-- 01. Tipos enumerados --------------------------------------------------
CREATE TYPE identidade.papel_usuario AS ENUM ('ATLETA', 'PROPRIETARIO', 'ADMINISTRADOR');
CREATE TYPE identidade.situacao_validacao AS ENUM ('PENDENTE', 'APROVADA', 'REJEITADA');
CREATE TYPE catalogo.situacao_publicacao AS ENUM ('RASCUNHO', 'EM_ANALISE', 'PUBLICADA', 'REJEITADA', 'SUSPENSA');
CREATE TYPE identidade.nivel_atleta AS ENUM ('INICIANTE', 'AMADOR', 'COMPETITIVO');
CREATE TYPE reservas.status_reserva AS ENUM (
  'PAGAMENTO_PENDENTE', 'CONFIRMADA', 'CONCLUIDA', 'EXPIRADA',
  'CANCELADA_PELO_ATLETA', 'CANCELADA_PELO_PROPRIETARIO', 'AUSENCIA'
);
CREATE TYPE reservas.status_participacao_reserva AS ENUM ('CONVIDADO', 'CONFIRMADO', 'RECUSADO', 'CANCELADO');
CREATE TYPE financeiro.status_pagamento AS ENUM ('ABERTO', 'PARCIALMENTE_PAGO', 'PAGO_TOTAL', 'CANCELADO', 'ESTORNADO');
CREATE TYPE financeiro.status_rateio_pagamento AS ENUM ('PENDENTE', 'PARCIAL', 'PAGO_GATEWAY', 'FALHOU', 'CANCELADO');
CREATE TYPE financeiro.metodo_pagamento AS ENUM ('PIX', 'CARTAO_CREDITO', 'CARTAO_DEBITO');
CREATE TYPE financeiro.status_transacao AS ENUM ('CRIADA', 'PENDENTE', 'APROVADA', 'RECUSADA', 'CANCELADA', 'ESTORNADA');
CREATE TYPE financeiro.status_reembolso AS ENUM ('SOLICITADO', 'EM_PROCESSAMENTO', 'CONCLUIDO', 'FALHOU');
CREATE TYPE identidade.finalidade_verificacao_email AS ENUM ('CADASTRO', 'ALTERACAO_EMAIL');
CREATE TYPE identidade.tipo_evento_autenticacao AS ENUM (
  'CADASTRO', 'LOGIN_SUCESSO', 'LOGIN_FALHA', 'LOGOUT',
  'RECUPERACAO_SOLICITADA', 'SENHA_REDEFINIDA', 'EMAIL_CONFIRMADO',
  'CONTA_BLOQUEADA', 'SESSAO_REVOGADA'
);

-- 02. Identidade e autenticacao propria --------------------------------
CREATE TABLE identidade.usuarios (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email varchar(255) NOT NULL,
  email_confirmado_em timestamptz,
  ativo boolean NOT NULL DEFAULT true,
  ultimo_login_em timestamptz,
  criado_em timestamptz NOT NULL DEFAULT now(),
  atualizado_em timestamptz,
  excluido_em timestamptz
);
CREATE UNIQUE INDEX usuarios_email_sem_diferenca_maiusculas
  ON identidade.usuarios (lower(btrim(email)));

-- Uma mesma conta pode ser ATLETA e PROPRIETARIO, simultaneamente.
CREATE TABLE identidade.usuarios_papeis (
  usuario_id uuid NOT NULL REFERENCES identidade.usuarios(id),
  papel identidade.papel_usuario NOT NULL,
  concedido_por_usuario_id uuid REFERENCES identidade.usuarios(id),
  concedido_em timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (usuario_id, papel)
);

CREATE TABLE identidade.credenciais_usuarios (
  usuario_id uuid PRIMARY KEY REFERENCES identidade.usuarios(id),
  hash_senha varchar(255) NOT NULL,
  senha_alterada_em timestamptz NOT NULL DEFAULT now(),
  falhas_consecutivas int NOT NULL DEFAULT 0 CHECK (falhas_consecutivas >= 0),
  bloqueado_ate timestamptz,
  troca_senha_obrigatoria boolean NOT NULL DEFAULT false,
  criado_em timestamptz NOT NULL DEFAULT now(),
  atualizado_em timestamptz,
  CONSTRAINT credenciais_somente_argon2id CHECK (hash_senha LIKE '$argon2id$%')
);

CREATE TABLE identidade.sessoes_usuarios (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario_id uuid NOT NULL REFERENCES identidade.usuarios(id),
  token_hash char(64) NOT NULL UNIQUE,
  criada_em timestamptz NOT NULL DEFAULT now(),
  ultimo_acesso_em timestamptz NOT NULL DEFAULT now(),
  expira_em timestamptz NOT NULL,
  revogada_em timestamptz,
  motivo_revogacao varchar(100),
  endereco_ip_criacao inet,
  agente_usuario varchar(300),
  CHECK (expira_em > criada_em),
  CHECK (ultimo_acesso_em >= criada_em),
  CHECK (revogada_em IS NULL OR revogada_em >= criada_em),
  CHECK (token_hash ~ '^[0-9a-f]{64}$')
);
CREATE INDEX sessoes_usuario_prazo ON identidade.sessoes_usuarios(usuario_id, expira_em);
CREATE INDEX sessoes_usuario_revogacao ON identidade.sessoes_usuarios(usuario_id, revogada_em);

CREATE TABLE identidade.tokens_recuperacao_senha (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario_id uuid NOT NULL REFERENCES identidade.usuarios(id),
  token_hash char(64) NOT NULL UNIQUE,
  criado_em timestamptz NOT NULL DEFAULT now(),
  expira_em timestamptz NOT NULL,
  utilizado_em timestamptz,
  revogado_em timestamptz,
  CHECK (expira_em > criado_em),
  CHECK (utilizado_em IS NULL OR utilizado_em >= criado_em),
  CHECK (token_hash ~ '^[0-9a-f]{64}$')
);
CREATE INDEX recuperacao_senha_usuario_prazo ON identidade.tokens_recuperacao_senha(usuario_id, expira_em);

CREATE TABLE identidade.tokens_verificacao_email (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario_id uuid NOT NULL REFERENCES identidade.usuarios(id),
  finalidade identidade.finalidade_verificacao_email NOT NULL,
  email_destino varchar(255) NOT NULL,
  token_hash char(64) NOT NULL UNIQUE,
  criado_em timestamptz NOT NULL DEFAULT now(),
  expira_em timestamptz NOT NULL,
  utilizado_em timestamptz,
  revogado_em timestamptz,
  CHECK (expira_em > criado_em),
  CHECK (token_hash ~ '^[0-9a-f]{64}$')
);
CREATE INDEX verificacao_email_usuario_prazo
  ON identidade.tokens_verificacao_email(usuario_id, finalidade, expira_em);

CREATE TABLE identidade.eventos_autenticacao (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario_id uuid REFERENCES identidade.usuarios(id),
  tipo identidade.tipo_evento_autenticacao NOT NULL,
  identificador_hash char(64),
  endereco_ip inet,
  agente_usuario varchar(300),
  ocorrido_em timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX eventos_autenticacao_usuario_data ON identidade.eventos_autenticacao(usuario_id, ocorrido_em);
CREATE INDEX eventos_autenticacao_tipo_data ON identidade.eventos_autenticacao(tipo, ocorrido_em);

-- 03. Atletas e proprietarios -------------------------------------------
CREATE TABLE identidade.atletas (
  id uuid PRIMARY KEY REFERENCES identidade.usuarios(id),
  nome_completo varchar(150) NOT NULL,
  cpf varchar(11) NOT NULL UNIQUE CHECK (cpf ~ '^[0-9]{11}$'),
  data_nascimento date NOT NULL,
  foto_url text,
  posicao_principal varchar(50),
  nivel identidade.nivel_atleta NOT NULL DEFAULT 'AMADOR',
  partidas_jogadas int NOT NULL DEFAULT 0 CHECK (partidas_jogadas >= 0),
  pontuacao_presenca numeric(5,2) NOT NULL DEFAULT 100.00
    CHECK (pontuacao_presenca BETWEEN 0 AND 100),
  criado_em timestamptz NOT NULL DEFAULT now(),
  atualizado_em timestamptz,
  excluido_em timestamptz
);

CREATE TABLE catalogo.esportes (
  id integer GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
  nome varchar(50) NOT NULL UNIQUE,
  descricao varchar(150),
  criado_em timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE identidade.atletas_esportes (
  atleta_id uuid NOT NULL REFERENCES identidade.atletas(id),
  esporte_id int NOT NULL REFERENCES catalogo.esportes(id),
  nivel identidade.nivel_atleta NOT NULL DEFAULT 'AMADOR',
  posicao_preferida varchar(50),
  criado_em timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (atleta_id, esporte_id)
);

CREATE TABLE identidade.proprietarios (
  id uuid PRIMARY KEY REFERENCES identidade.usuarios(id),
  razao_social varchar(150) NOT NULL,
  nome_fantasia varchar(150),
  tipo_documento varchar(4) NOT NULL CHECK (tipo_documento IN ('CPF','CNPJ')),
  numero_documento varchar(14) NOT NULL UNIQUE,
  telefone varchar(20),
  identificador_repasse_gateway varchar(150),
  situacao_validacao identidade.situacao_validacao NOT NULL DEFAULT 'PENDENTE',
  validado_por_usuario_id uuid REFERENCES identidade.usuarios(id),
  validado_em timestamptz,
  motivo_validacao text,
  criado_em timestamptz NOT NULL DEFAULT now(),
  atualizado_em timestamptz,
  excluido_em timestamptz,
  CHECK ((tipo_documento = 'CPF' AND numero_documento ~ '^[0-9]{11}$')
     OR (tipo_documento = 'CNPJ' AND numero_documento ~ '^[0-9]{14}$')),
  CHECK (situacao_validacao <> 'APROVADA'
     OR (validado_por_usuario_id IS NOT NULL AND validado_em IS NOT NULL))
);

-- 04. Arenas, quadras, esportes e funcionamento -------------------------
CREATE TABLE catalogo.arenas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  proprietario_id uuid NOT NULL REFERENCES identidade.proprietarios(id),
  nome varchar(100) NOT NULL,
  descricao text,
  endereco text NOT NULL,
  bairro varchar(100),
  cidade varchar(100) NOT NULL,
  estado char(2) NOT NULL,
  cep varchar(8),
  latitude numeric(10,8) NOT NULL CHECK (latitude BETWEEN -90 AND 90),
  longitude numeric(11,8) NOT NULL CHECK (longitude BETWEEN -180 AND 180),
  fuso_horario varchar(60) NOT NULL DEFAULT 'America/Sao_Paulo',
  telefone_contato varchar(20),
  percentual_regra_deposito numeric(5,2) NOT NULL DEFAULT 30.00
    CHECK (percentual_regra_deposito BETWEEN 0 AND 100),
  situacao_publicacao catalogo.situacao_publicacao NOT NULL DEFAULT 'RASCUNHO',
  publicada_por_usuario_id uuid REFERENCES identidade.usuarios(id),
  publicada_em timestamptz,
  ativa boolean NOT NULL DEFAULT true,
  criado_em timestamptz NOT NULL DEFAULT now(),
  atualizado_em timestamptz,
  excluido_em timestamptz,
  CHECK (cep IS NULL OR cep ~ '^[0-9]{8}$'),
  CHECK (situacao_publicacao <> 'PUBLICADA'
     OR (publicada_por_usuario_id IS NOT NULL AND publicada_em IS NOT NULL))
);
CREATE INDEX arenas_geolocalizacao ON catalogo.arenas(latitude, longitude);
CREATE INDEX arenas_busca_local ON catalogo.arenas(situacao_publicacao, cidade, bairro);
CREATE INDEX arenas_proprietario ON catalogo.arenas(proprietario_id);

CREATE TABLE catalogo.gestores_arena (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  arena_id uuid NOT NULL REFERENCES catalogo.arenas(id),
  usuario_id uuid NOT NULL REFERENCES identidade.usuarios(id),
  cargo varchar(50) NOT NULL,
  ativo boolean NOT NULL DEFAULT true,
  criado_em timestamptz NOT NULL DEFAULT now(),
  atualizado_em timestamptz,
  excluido_em timestamptz,
  UNIQUE (arena_id, usuario_id)
);

CREATE TABLE catalogo.imagens_arena (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  arena_id uuid NOT NULL REFERENCES catalogo.arenas(id),
  url text NOT NULL,
  descricao varchar(150),
  principal boolean NOT NULL DEFAULT false,
  ordem int NOT NULL DEFAULT 0,
  criado_em timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX imagens_arena_principal
  ON catalogo.imagens_arena(arena_id) WHERE principal;

CREATE TABLE catalogo.quadras (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  arena_id uuid NOT NULL REFERENCES catalogo.arenas(id),
  nome varchar(50) NOT NULL,
  descricao text,
  tipo_piso varchar(80),
  coberta boolean NOT NULL DEFAULT false,
  possui_iluminacao boolean NOT NULL DEFAULT false,
  capacidade_maxima int CHECK (capacidade_maxima IS NULL OR capacidade_maxima > 0),
  preco_base_hora numeric(10,2) NOT NULL CHECK (preco_base_hora >= 0),
  ativa boolean NOT NULL DEFAULT true,
  criado_em timestamptz NOT NULL DEFAULT now(),
  atualizado_em timestamptz,
  excluido_em timestamptz,
  UNIQUE (arena_id, nome)
);
CREATE INDEX quadras_por_arena ON catalogo.quadras(arena_id);

CREATE TABLE catalogo.imagens_quadra (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  quadra_id uuid NOT NULL REFERENCES catalogo.quadras(id),
  url text NOT NULL,
  descricao varchar(150),
  principal boolean NOT NULL DEFAULT false,
  ordem int NOT NULL DEFAULT 0,
  criado_em timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX imagens_quadra_principal ON catalogo.imagens_quadra(quadra_id) WHERE principal;

CREATE TABLE catalogo.esportes_quadra (
  quadra_id uuid NOT NULL REFERENCES catalogo.quadras(id),
  esporte_id int NOT NULL REFERENCES catalogo.esportes(id),
  criado_em timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (quadra_id, esporte_id)
);
CREATE INDEX esportes_quadra_por_esporte ON catalogo.esportes_quadra(esporte_id);

CREATE TABLE catalogo.horarios_quadra (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  quadra_id uuid NOT NULL REFERENCES catalogo.quadras(id),
  dia_da_semana int NOT NULL CHECK (dia_da_semana BETWEEN 0 AND 6),
  hora_inicio time NOT NULL,
  hora_fim time NOT NULL,
  criado_em timestamptz NOT NULL DEFAULT now(),
  atualizado_em timestamptz,
  excluido_em timestamptz,
  CHECK (hora_inicio < hora_fim)
);
CREATE INDEX horarios_quadra_semana ON catalogo.horarios_quadra(quadra_id, dia_da_semana);

-- 05. Reservas e bloqueio transacional ---------------------------------
CREATE TABLE reservas.reservas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  quadra_id uuid NOT NULL,
  atleta_id uuid NOT NULL REFERENCES identidade.atletas(id),
  esporte_id int NOT NULL,
  inicio_em timestamptz NOT NULL,
  fim_em timestamptz NOT NULL,
  status reservas.status_reserva NOT NULL DEFAULT 'PAGAMENTO_PENDENTE',
  expira_em timestamptz,
  confirmada_em timestamptz,
  cancelada_em timestamptz,
  motivo_cancelamento text,
  preco_total_contratado numeric(10,2) NOT NULL
    CHECK (preco_total_contratado >= 0),
  percentual_deposito_contratado numeric(5,2) NOT NULL
    CHECK (percentual_deposito_contratado BETWEEN 0 AND 100),
  criado_em timestamptz NOT NULL DEFAULT now(),
  atualizado_em timestamptz,
  excluido_em timestamptz,
  FOREIGN KEY (quadra_id, esporte_id)
    REFERENCES catalogo.esportes_quadra(quadra_id, esporte_id),
  CHECK (fim_em > inicio_em)
);
CREATE INDEX reservas_por_quadra_data ON reservas.reservas(quadra_id, inicio_em);
CREATE INDEX reservas_expiracao ON reservas.reservas(status, expira_em);
CREATE INDEX reservas_por_atleta ON reservas.reservas(atleta_id, inicio_em DESC);

CREATE TABLE reservas.participantes_reserva (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reserva_id uuid NOT NULL REFERENCES reservas.reservas(id),
  atleta_id uuid NOT NULL REFERENCES identidade.atletas(id),
  status reservas.status_participacao_reserva NOT NULL DEFAULT 'CONVIDADO',
  confirmou_em timestamptz,
  criado_em timestamptz NOT NULL DEFAULT now(),
  atualizado_em timestamptz,
  excluido_em timestamptz,
  UNIQUE (reserva_id, atleta_id)
);

-- Tabela derivada da reserva: impede conflito inclusive entre transacoes.
CREATE TABLE reservas.ocupacoes_quadra (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  quadra_id uuid NOT NULL REFERENCES catalogo.quadras(id),
  reserva_id uuid NOT NULL UNIQUE REFERENCES reservas.reservas(id) ON DELETE CASCADE,
  inicio_em timestamptz NOT NULL,
  fim_em timestamptz NOT NULL,
  CHECK (fim_em > inicio_em),
  CONSTRAINT ocupacoes_sem_sobreposicao
    EXCLUDE USING gist (
      quadra_id WITH =,
      tstzrange(inicio_em, fim_em, '[)') WITH &&
    )
);

-- 06. Pagamentos, cotas, transacoes e estornos --------------------------
CREATE TABLE financeiro.pagamentos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reserva_id uuid NOT NULL UNIQUE REFERENCES reservas.reservas(id),
  valor_total numeric(10,2) NOT NULL CHECK (valor_total >= 0),
  valor_deposito_exigido numeric(10,2) NOT NULL,
  rateio_fechado boolean NOT NULL DEFAULT false,
  status financeiro.status_pagamento NOT NULL DEFAULT 'ABERTO',
  criado_em timestamptz NOT NULL DEFAULT now(),
  atualizado_em timestamptz,
  excluido_em timestamptz,
  UNIQUE (id, reserva_id),
  CHECK (valor_deposito_exigido BETWEEN 0 AND valor_total)
);

CREATE TABLE financeiro.rateios_pagamento (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pagamento_id uuid NOT NULL,
  reserva_id uuid NOT NULL,
  atleta_id uuid NOT NULL,
  valor_devido numeric(10,2) NOT NULL CHECK (valor_devido > 0),
  status financeiro.status_rateio_pagamento NOT NULL DEFAULT 'PENDENTE',
  vencimento_em timestamptz,
  criado_em timestamptz NOT NULL DEFAULT now(),
  atualizado_em timestamptz,
  excluido_em timestamptz,
  UNIQUE (pagamento_id, atleta_id),
  FOREIGN KEY (pagamento_id, reserva_id) REFERENCES financeiro.pagamentos(id, reserva_id),
  FOREIGN KEY (reserva_id, atleta_id)
    REFERENCES reservas.participantes_reserva(reserva_id, atleta_id)
);

CREATE TABLE financeiro.transacoes_pagamento (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  rateio_id uuid NOT NULL REFERENCES financeiro.rateios_pagamento(id),
  pagador_usuario_id uuid NOT NULL REFERENCES identidade.usuarios(id),
  valor numeric(10,2) NOT NULL CHECK (valor > 0),
  metodo financeiro.metodo_pagamento NOT NULL,
  status financeiro.status_transacao NOT NULL DEFAULT 'CRIADA',
  id_transacao_gateway varchar(150) UNIQUE,
  chave_idempotencia varchar(150) UNIQUE,
  confirmada_em timestamptz,
  criado_em timestamptz NOT NULL DEFAULT now(),
  atualizado_em timestamptz,
  excluido_em timestamptz
);
CREATE INDEX transacoes_por_rateio ON financeiro.transacoes_pagamento(rateio_id, status);

CREATE TABLE financeiro.reembolsos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  transacao_id uuid NOT NULL REFERENCES financeiro.transacoes_pagamento(id),
  valor numeric(10,2) NOT NULL CHECK (valor > 0),
  motivo text NOT NULL,
  status financeiro.status_reembolso NOT NULL DEFAULT 'SOLICITADO',
  id_reembolso_gateway varchar(150) UNIQUE,
  solicitado_em timestamptz NOT NULL DEFAULT now(),
  concluido_em timestamptz,
  atualizado_em timestamptz,
  excluido_em timestamptz
);
CREATE INDEX reembolsos_por_transacao ON financeiro.reembolsos(transacao_id, status);

-- 07. Avaliacao depois de partida concluida ----------------------------
CREATE TABLE avaliacoes.avaliacoes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reserva_id uuid NOT NULL REFERENCES reservas.reservas(id),
  atleta_id uuid NOT NULL REFERENCES identidade.atletas(id),
  arena_id uuid NOT NULL REFERENCES catalogo.arenas(id),
  nota int NOT NULL CHECK (nota BETWEEN 1 AND 5),
  comentario text,
  criado_em timestamptz NOT NULL DEFAULT now(),
  atualizado_em timestamptz,
  excluido_em timestamptz,
  UNIQUE (reserva_id, atleta_id)
);
CREATE INDEX avaliacoes_por_arena ON avaliacoes.avaliacoes(arena_id);

-- 08. Funcoes e gatilhos de integridade: continuacao abaixo -------------

-- Aprovacao do titular somente por conta com papel ADMINISTRADOR.
CREATE FUNCTION identidade.juppi_validar_proprietario()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.situacao_validacao = 'APROVADA' THEN
    IF NOT EXISTS (
      SELECT 1 FROM identidade.usuarios_papeis up JOIN identidade.usuarios u ON u.id = up.usuario_id
      WHERE up.usuario_id = NEW.validado_por_usuario_id
        AND up.papel = 'ADMINISTRADOR' AND u.ativo AND u.excluido_em IS NULL
    ) THEN
      RAISE EXCEPTION 'Apenas um administrador ativo pode validar proprietarios';
    END IF;
    NEW.validado_em := COALESCE(NEW.validado_em, now());
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER proprietarios_verificar_aprovacao
BEFORE INSERT OR UPDATE OF situacao_validacao, validado_por_usuario_id
ON identidade.proprietarios FOR EACH ROW EXECUTE FUNCTION identidade.juppi_validar_proprietario();

CREATE FUNCTION catalogo.juppi_restringir_publicacao_arena()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.situacao_publicacao = 'PUBLICADA' THEN
    IF NOT EXISTS (
      SELECT 1 FROM identidade.proprietarios p
      WHERE p.id = NEW.proprietario_id
        AND p.situacao_validacao = 'APROVADA' AND p.excluido_em IS NULL
    ) THEN
      RAISE EXCEPTION 'Arena nao pode ser publicada antes da validacao do titular';
    END IF;
    IF NOT EXISTS (
      SELECT 1 FROM identidade.usuarios_papeis up JOIN identidade.usuarios u ON u.id = up.usuario_id
      WHERE up.usuario_id = NEW.publicada_por_usuario_id
        AND up.papel = 'ADMINISTRADOR' AND u.ativo AND u.excluido_em IS NULL
    ) THEN
      RAISE EXCEPTION 'Publicacao exige aprovacao de um administrador';
    END IF;
    NEW.publicada_em := COALESCE(NEW.publicada_em, now());
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER arenas_exigir_aprovacao
BEFORE INSERT OR UPDATE OF situacao_publicacao, proprietario_id, publicada_por_usuario_id
ON catalogo.arenas FOR EACH ROW EXECUTE FUNCTION catalogo.juppi_restringir_publicacao_arena();

CREATE FUNCTION identidade.juppi_suspender_arenas_titular()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF OLD.situacao_validacao = 'APROVADA'
     AND NEW.situacao_validacao <> 'APROVADA' THEN
    UPDATE catalogo.arenas SET situacao_publicacao = 'SUSPENSA', atualizado_em = now()
    WHERE proprietario_id = NEW.id AND situacao_publicacao = 'PUBLICADA';
  END IF;
  RETURN NULL;
END;
$$;
CREATE TRIGGER proprietarios_suspender_arenas
AFTER UPDATE OF situacao_validacao ON identidade.proprietarios
FOR EACH ROW EXECUTE FUNCTION identidade.juppi_suspender_arenas_titular();

-- Horarios recorrentes nao podem se sobrepor na mesma quadra/dia.
CREATE FUNCTION catalogo.juppi_conferir_horario_quadra()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  PERFORM 1 FROM catalogo.quadras WHERE id = NEW.quadra_id FOR UPDATE;
  IF EXISTS (
    SELECT 1 FROM catalogo.horarios_quadra h
    WHERE h.quadra_id = NEW.quadra_id AND h.dia_da_semana = NEW.dia_da_semana
      AND h.id <> NEW.id AND h.excluido_em IS NULL
      AND NEW.hora_inicio < h.hora_fim AND NEW.hora_fim > h.hora_inicio
  ) THEN
    RAISE EXCEPTION 'Horarios semanais sobrepostos na mesma quadra';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER horarios_quadra_sem_choque
BEFORE INSERT OR UPDATE OF quadra_id, dia_da_semana, hora_inicio, hora_fim
ON catalogo.horarios_quadra FOR EACH ROW EXECUTE FUNCTION catalogo.juppi_conferir_horario_quadra();

-- Uma reserva so pode usar quadra, arena e esporte publicamente disponiveis.
-- Todos os horarios do MVP permanecem no mesmo dia LOCAL da arena.
CREATE FUNCTION reservas.juppi_verificar_reserva()
RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  v_fuso text;
  v_preco_hora numeric;
  v_percentual_deposito numeric;
  v_inicio_local timestamp;
  v_fim_local timestamp;
  v_total numeric;
BEGIN
  -- No MVP, reagendar significa cancelar e fazer outra reserva.
  -- Valores contratados nao mudam quando a arena reajusta tarifas.
  IF TG_OP = 'UPDATE' THEN
    IF (NEW.quadra_id, NEW.esporte_id, NEW.inicio_em, NEW.fim_em,
        NEW.preco_total_contratado, NEW.percentual_deposito_contratado)
       IS DISTINCT FROM
       (OLD.quadra_id, OLD.esporte_id, OLD.inicio_em, OLD.fim_em,
        OLD.preco_total_contratado, OLD.percentual_deposito_contratado) THEN
      RAISE EXCEPTION 'Quadra, esporte, horario e valores da reserva sao imutaveis';
    END IF;
    RETURN NEW;
  END IF;
  SELECT a.fuso_horario, q.preco_base_hora, a.percentual_regra_deposito
    INTO v_fuso, v_preco_hora, v_percentual_deposito
  FROM catalogo.quadras q JOIN catalogo.arenas a ON a.id = q.arena_id
  WHERE q.id = NEW.quadra_id
    AND q.ativa AND q.excluido_em IS NULL
    AND a.ativa AND a.excluido_em IS NULL
    AND a.situacao_publicacao = 'PUBLICADA';
  IF v_fuso IS NULL THEN
    RAISE EXCEPTION 'Quadra ou arena indisponivel para reservas';
  END IF;
  IF NEW.inicio_em <= now() THEN
    RAISE EXCEPTION 'A reserva deve comecar no futuro';
  END IF;
  v_inicio_local := NEW.inicio_em AT TIME ZONE v_fuso;
  v_fim_local := NEW.fim_em AT TIME ZONE v_fuso;
  IF v_inicio_local::date <> v_fim_local::date OR NOT EXISTS (
    SELECT 1 FROM catalogo.horarios_quadra h
    WHERE h.quadra_id = NEW.quadra_id AND h.excluido_em IS NULL
      AND h.dia_da_semana = EXTRACT(DOW FROM v_inicio_local)::int
      AND v_inicio_local::time >= h.hora_inicio
      AND v_fim_local::time <= h.hora_fim
  ) THEN
    RAISE EXCEPTION 'Reserva fora do funcionamento da quadra';
  END IF;
  -- MVP sem desconto dinamico: tarifa contratada corresponde ao preco base.
  v_total := round(v_preco_hora * (EXTRACT(EPOCH FROM (NEW.fim_em - NEW.inicio_em)) / 3600), 2);
  IF NEW.preco_total_contratado <> v_total THEN
    RAISE EXCEPTION 'Preco da reserva divergente: esperado %', v_total;
  END IF;
  IF NEW.percentual_deposito_contratado <> v_percentual_deposito THEN
    RAISE EXCEPTION 'Percentual contratado difere da regra atual da arena';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER reservas_verificar_disponibilidade
BEFORE INSERT OR UPDATE OF quadra_id, esporte_id, inicio_em, fim_em,
  preco_total_contratado, percentual_deposito_contratado
ON reservas.reservas FOR EACH ROW EXECUTE FUNCTION reservas.juppi_verificar_reserva();

-- RD 001: reserva comecara pendente por no maximo 15 minutos.
CREATE FUNCTION reservas.juppi_preparar_reserva()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.status <> 'PAGAMENTO_PENDENTE' THEN
      RAISE EXCEPTION 'Reserva deve iniciar em PAGAMENTO_PENDENTE';
    END IF;
    IF NEW.expira_em IS NULL THEN
      NEW.expira_em := now() + interval '15 minutes';
    END IF;
    IF NEW.expira_em <= now()
       OR NEW.expira_em > now() + interval '15 minutes' THEN
      RAISE EXCEPTION 'Prazo de checkout deve ser de ate 15 minutos';
    END IF;
  ELSE
    IF OLD.status IN ('CONCLUIDA','EXPIRADA','CANCELADA_PELO_ATLETA',
                      'CANCELADA_PELO_PROPRIETARIO','AUSENCIA')
       AND NEW.status <> OLD.status THEN
      RAISE EXCEPTION 'Estado final de reserva nao pode ser reaberto';
    END IF;
    IF OLD.status = 'PAGAMENTO_PENDENTE'
       AND NEW.status NOT IN ('PAGAMENTO_PENDENTE','CONFIRMADA','EXPIRADA',
                              'CANCELADA_PELO_ATLETA','CANCELADA_PELO_PROPRIETARIO') THEN
      RAISE EXCEPTION 'Transicao de reserva pendente invalida';
    END IF;
    IF OLD.status = 'CONFIRMADA'
       AND NEW.status NOT IN ('CONFIRMADA','CONCLUIDA','AUSENCIA',
                              'CANCELADA_PELO_ATLETA','CANCELADA_PELO_PROPRIETARIO') THEN
      RAISE EXCEPTION 'Transicao de reserva confirmada invalida';
    END IF;
    IF NEW.status IN ('CONCLUIDA','AUSENCIA')
       AND NEW.status <> OLD.status AND now() < NEW.fim_em THEN
      RAISE EXCEPTION 'Partida so pode ser concluida apos o fim previsto';
    END IF;
    IF NEW.status = 'EXPIRADA'
       AND (OLD.status <> 'PAGAMENTO_PENDENTE' OR now() < OLD.expira_em) THEN
      RAISE EXCEPTION 'Reserva so pode expirar apos o prazo';
    END IF;
    IF NEW.status IN ('CANCELADA_PELO_ATLETA','CANCELADA_PELO_PROPRIETARIO')
       AND NEW.status <> OLD.status THEN
      NEW.cancelada_em := now();
    END IF;
    IF NEW.status = 'CONFIRMADA' AND OLD.status <> 'CONFIRMADA' THEN
      NEW.confirmada_em := now();
    END IF;
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER a_reservas_preparar_status
BEFORE INSERT OR UPDATE OF status ON reservas.reservas
FOR EACH ROW EXECUTE FUNCTION reservas.juppi_preparar_reserva();

-- A tabela ocupacoes_quadra e sempre sincronizada dentro da mesma transacao.
CREATE FUNCTION reservas.juppi_sincronizar_ocupacao()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    DELETE FROM reservas.ocupacoes_quadra WHERE reserva_id = OLD.id;
  ELSIF NEW.excluido_em IS NULL AND NEW.status IN
    ('PAGAMENTO_PENDENTE','CONFIRMADA','CONCLUIDA','AUSENCIA') THEN
    INSERT INTO reservas.ocupacoes_quadra (quadra_id, reserva_id, inicio_em, fim_em)
    VALUES (NEW.quadra_id, NEW.id, NEW.inicio_em, NEW.fim_em)
    ON CONFLICT (reserva_id) DO UPDATE SET
      quadra_id = EXCLUDED.quadra_id,
      inicio_em = EXCLUDED.inicio_em,
      fim_em = EXCLUDED.fim_em;
  ELSE
    DELETE FROM reservas.ocupacoes_quadra WHERE reserva_id = NEW.id;
  END IF;
  RETURN NULL;
END;
$$;
CREATE TRIGGER reservas_atualizar_ocupacao
AFTER INSERT OR UPDATE OR DELETE ON reservas.reservas
FOR EACH ROW EXECUTE FUNCTION reservas.juppi_sincronizar_ocupacao();

-- O atleta organizador faz parte da reserva criada.
CREATE FUNCTION reservas.juppi_incluir_organizador()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  INSERT INTO reservas.participantes_reserva (reserva_id, atleta_id, status, confirmou_em)
  VALUES (NEW.id, NEW.atleta_id, 'CONFIRMADO', now());
  RETURN NULL;
END;
$$;
CREATE TRIGGER reservas_adicionar_organizador
AFTER INSERT ON reservas.reservas FOR EACH ROW EXECUTE FUNCTION reservas.juppi_incluir_organizador();

-- Chamar periodicamente no Spring Boot (por exemplo, a cada minuto).
-- Uma nova tentativa de reserva tambem limpa pendencias vencidas da quadra.
CREATE FUNCTION reservas.juppi_expirar_reservas_pendentes()
RETURNS integer LANGUAGE plpgsql AS $$
DECLARE v_quantidade integer;
BEGIN
  UPDATE reservas.reservas SET status = 'EXPIRADA', atualizado_em = now()
  WHERE status = 'PAGAMENTO_PENDENTE' AND expira_em <= now()
    AND excluido_em IS NULL;
  GET DIAGNOSTICS v_quantidade = ROW_COUNT;
  RETURN v_quantidade;
END;
$$;

CREATE FUNCTION reservas.juppi_limpar_pendencias_da_quadra()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  UPDATE reservas.reservas SET status = 'EXPIRADA', atualizado_em = now()
  WHERE quadra_id = NEW.quadra_id AND status = 'PAGAMENTO_PENDENTE'
    AND expira_em <= now() AND excluido_em IS NULL;
  RETURN NEW;
END;
$$;
CREATE TRIGGER a_reservas_limpar_pendencias
BEFORE INSERT ON reservas.reservas
FOR EACH ROW EXECUTE FUNCTION reservas.juppi_limpar_pendencias_da_quadra();

-- Rateios: quando rateio_fechado=true, soma das cotas deve igualar total.
CREATE FUNCTION financeiro.juppi_conferir_rateios(p_pagamento_id uuid)
RETURNS void LANGUAGE plpgsql AS $$
DECLARE v_total numeric; v_soma numeric; v_fechado boolean;
BEGIN
  SELECT valor_total, rateio_fechado INTO v_total, v_fechado
  FROM financeiro.pagamentos WHERE id = p_pagamento_id AND excluido_em IS NULL FOR UPDATE;
  IF NOT FOUND THEN RETURN; END IF;
  SELECT COALESCE(SUM(valor_devido),0) INTO v_soma
  FROM financeiro.rateios_pagamento
  WHERE pagamento_id = p_pagamento_id AND excluido_em IS NULL;
  IF v_soma > v_total OR (v_fechado AND v_soma <> v_total) THEN
    RAISE EXCEPTION 'Rateios inconsistentes: total %, cotas %', v_total, v_soma;
  END IF;
END;
$$;
CREATE FUNCTION financeiro.juppi_validar_rateios_diferidos()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_TABLE_NAME = 'pagamentos' THEN
    IF TG_OP <> 'DELETE' THEN PERFORM financeiro.juppi_conferir_rateios(NEW.id); END IF;
  ELSE
    IF TG_OP IN ('UPDATE','DELETE') THEN PERFORM financeiro.juppi_conferir_rateios(OLD.pagamento_id); END IF;
    IF TG_OP IN ('INSERT','UPDATE') THEN PERFORM financeiro.juppi_conferir_rateios(NEW.pagamento_id); END IF;
  END IF;
  RETURN NULL;
END;
$$;
CREATE CONSTRAINT TRIGGER pagamentos_conferir_rateios
AFTER INSERT OR UPDATE OR DELETE ON financeiro.pagamentos
DEFERRABLE INITIALLY DEFERRED
FOR EACH ROW EXECUTE FUNCTION financeiro.juppi_validar_rateios_diferidos();
CREATE CONSTRAINT TRIGGER rateios_conferir_total
AFTER INSERT OR UPDATE OR DELETE ON financeiro.rateios_pagamento
DEFERRABLE INITIALLY DEFERRED
FOR EACH ROW EXECUTE FUNCTION financeiro.juppi_validar_rateios_diferidos();

-- Pagamento de reserva deve refletir o preco historico contratado.
CREATE FUNCTION financeiro.juppi_validar_pagamento()
RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE v_preco numeric; v_percentual numeric;
BEGIN
  SELECT r.preco_total_contratado, r.percentual_deposito_contratado
  INTO v_preco, v_percentual
  FROM reservas.reservas r
  WHERE r.id = NEW.reserva_id;
  IF v_preco IS NULL OR NEW.valor_total <> v_preco THEN
    RAISE EXCEPTION 'Valor total do pagamento difere da reserva';
  END IF;
  IF NEW.valor_deposito_exigido <> round(v_preco * v_percentual / 100, 2) THEN
    RAISE EXCEPTION 'Deposito exigido difere da regra da arena';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER pagamentos_conferir_valores
BEFORE INSERT OR UPDATE OF reserva_id, valor_total, valor_deposito_exigido
ON financeiro.pagamentos FOR EACH ROW EXECUTE FUNCTION financeiro.juppi_validar_pagamento();

-- RD 001: so confirma apos transacoes aprovadas pelo gateway.
CREATE FUNCTION reservas.juppi_confirmacao_exige_pagamento()
RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE v_id uuid; v_deposito numeric; v_aprovado numeric; v_devolvido numeric;
BEGIN
  IF NEW.status <> 'CONFIRMADA'
     OR (TG_OP = 'UPDATE' AND OLD.status = 'CONFIRMADA') THEN
    RETURN NEW;
  END IF;
  IF NEW.expira_em IS NULL OR now() > NEW.expira_em THEN
    RAISE EXCEPTION 'Checkout expirado; a reserva nao pode ser confirmada';
  END IF;
  SELECT p.id, p.valor_deposito_exigido INTO v_id, v_deposito
  FROM financeiro.pagamentos p
  WHERE p.reserva_id = NEW.id AND p.excluido_em IS NULL FOR UPDATE;
  IF v_id IS NULL THEN
    RAISE EXCEPTION 'Reserva nao pode ser confirmada sem pagamento';
  END IF;
  SELECT COALESCE(SUM(t.valor),0) INTO v_aprovado
  FROM financeiro.rateios_pagamento rp JOIN financeiro.transacoes_pagamento t ON t.rateio_id = rp.id
  WHERE rp.pagamento_id = v_id AND rp.excluido_em IS NULL
    AND t.excluido_em IS NULL AND t.status IN ('APROVADA','ESTORNADA');
  SELECT COALESCE(SUM(re.valor),0) INTO v_devolvido
  FROM financeiro.rateios_pagamento rp JOIN financeiro.transacoes_pagamento t ON t.rateio_id = rp.id
    JOIN financeiro.reembolsos re ON re.transacao_id = t.id
  WHERE rp.pagamento_id = v_id AND re.status = 'CONCLUIDO'
    AND rp.excluido_em IS NULL AND t.excluido_em IS NULL AND re.excluido_em IS NULL;
  IF v_aprovado - v_devolvido < v_deposito THEN
    RAISE EXCEPTION 'Sinal insuficiente para confirmar reserva: recebido %, exigido %',
      v_aprovado - v_devolvido, v_deposito;
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER b_reservas_confirmacao_financeira
BEFORE INSERT OR UPDATE OF status ON reservas.reservas
FOR EACH ROW EXECUTE FUNCTION reservas.juppi_confirmacao_exige_pagamento();

-- O status APROVADA so pode ser atribuido pelo backend apos webhook valido.
CREATE FUNCTION financeiro.juppi_preparar_transacao_gateway()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.status = 'APROVADA' THEN
    IF NEW.id_transacao_gateway IS NULL THEN
      RAISE EXCEPTION 'Transacao aprovada exige identificador do gateway';
    END IF;
    NEW.confirmada_em := COALESCE(NEW.confirmada_em, now());
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER transacoes_exigir_gateway
BEFORE INSERT OR UPDATE OF status, id_transacao_gateway
ON financeiro.transacoes_pagamento FOR EACH ROW EXECUTE FUNCTION financeiro.juppi_preparar_transacao_gateway();

-- Evita que o saldo aprovado (descontados estornos concluidos)
-- supere a cota devida pelo participante.
CREATE FUNCTION financeiro.juppi_conferir_cota(p_rateio_id uuid)
RETURNS void LANGUAGE plpgsql AS $$
DECLARE v_devido numeric; v_recebido numeric; v_reembolsado numeric;
BEGIN
  SELECT valor_devido INTO v_devido
  FROM financeiro.rateios_pagamento WHERE id = p_rateio_id AND excluido_em IS NULL
  FOR UPDATE;
  IF NOT FOUND THEN RETURN; END IF;
  SELECT COALESCE(SUM(valor),0) INTO v_recebido
  FROM financeiro.transacoes_pagamento
  WHERE rateio_id = p_rateio_id AND excluido_em IS NULL
    AND status IN ('APROVADA','ESTORNADA');
  SELECT COALESCE(SUM(re.valor),0) INTO v_reembolsado
  FROM financeiro.reembolsos re
    JOIN financeiro.transacoes_pagamento t ON t.id = re.transacao_id
  WHERE t.rateio_id = p_rateio_id AND re.status = 'CONCLUIDO'
    AND re.excluido_em IS NULL AND t.excluido_em IS NULL;
  IF v_reembolsado > v_recebido
     OR v_recebido - v_reembolsado > v_devido THEN
    RAISE EXCEPTION 'Cota financeira inconsistente: devido %, aprovado %, estornado %',
      v_devido, v_recebido, v_reembolsado;
  END IF;
END;
$$;
CREATE FUNCTION financeiro.juppi_conferir_cota_diferida()
RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE v_rateio_id uuid;
BEGIN
  IF TG_TABLE_NAME = 'rateios_pagamento' THEN
    IF TG_OP IN ('INSERT','UPDATE') THEN PERFORM financeiro.juppi_conferir_cota(NEW.id); END IF;
  ELSIF TG_TABLE_NAME = 'transacoes_pagamento' THEN
    IF TG_OP IN ('UPDATE','DELETE') THEN PERFORM financeiro.juppi_conferir_cota(OLD.rateio_id); END IF;
    IF TG_OP IN ('INSERT','UPDATE') THEN PERFORM financeiro.juppi_conferir_cota(NEW.rateio_id); END IF;
  ELSIF TG_TABLE_NAME = 'reembolsos' THEN
    IF TG_OP IN ('UPDATE','DELETE') THEN
      SELECT rateio_id INTO v_rateio_id
      FROM financeiro.transacoes_pagamento WHERE id = OLD.transacao_id;
      IF FOUND THEN PERFORM financeiro.juppi_conferir_cota(v_rateio_id); END IF;
    END IF;
    IF TG_OP IN ('INSERT','UPDATE') THEN
      SELECT rateio_id INTO v_rateio_id
      FROM financeiro.transacoes_pagamento WHERE id = NEW.transacao_id;
      IF FOUND THEN PERFORM financeiro.juppi_conferir_cota(v_rateio_id); END IF;
    END IF;
  END IF;
  RETURN NULL;
END;
$$;
CREATE CONSTRAINT TRIGGER transacoes_conferir_cota
AFTER INSERT OR UPDATE OR DELETE ON financeiro.transacoes_pagamento
DEFERRABLE INITIALLY DEFERRED
FOR EACH ROW EXECUTE FUNCTION financeiro.juppi_conferir_cota_diferida();
CREATE CONSTRAINT TRIGGER rateios_conferir_cota
AFTER INSERT OR UPDATE OR DELETE ON financeiro.rateios_pagamento
DEFERRABLE INITIALLY DEFERRED
FOR EACH ROW EXECUTE FUNCTION financeiro.juppi_conferir_cota_diferida();
CREATE CONSTRAINT TRIGGER reembolsos_conferir_cota
AFTER INSERT OR UPDATE OR DELETE ON financeiro.reembolsos
DEFERRABLE INITIALLY DEFERRED
FOR EACH ROW EXECUTE FUNCTION financeiro.juppi_conferir_cota_diferida();

-- RD 005: estorno integral quando faltam pelo menos 24 horas para a
-- partida; com menos de 24 horas, retem-se o sinal. Se a arena
-- cancelar, o valor elegivel e sempre integral.
-- Retorna o LIMITE TOTAL a ser devolvido (nao o saldo restante).
CREATE FUNCTION financeiro.juppi_limite_reembolso_reserva(p_reserva_id uuid)
RETURNS numeric LANGUAGE plpgsql AS $$
DECLARE
  v_inicio timestamptz;
  v_cancelada timestamptz;
  v_status reservas.status_reserva;
  v_deposito numeric;
  v_pagamento_id uuid;
  v_aprovado numeric;
BEGIN
  SELECT r.inicio_em, r.cancelada_em, r.status,
         p.valor_deposito_exigido, p.id
    INTO v_inicio, v_cancelada, v_status, v_deposito, v_pagamento_id
  FROM reservas.reservas r
    JOIN financeiro.pagamentos p ON p.reserva_id = r.id AND p.excluido_em IS NULL
  WHERE r.id = p_reserva_id;
  IF NOT FOUND OR v_status NOT IN
    ('CANCELADA_PELO_ATLETA','CANCELADA_PELO_PROPRIETARIO') THEN
    RETURN 0;
  END IF;
  SELECT COALESCE(SUM(t.valor),0) INTO v_aprovado
  FROM financeiro.rateios_pagamento rp
    JOIN financeiro.transacoes_pagamento t ON t.rateio_id = rp.id
  WHERE rp.pagamento_id = v_pagamento_id
    AND t.status IN ('APROVADA','ESTORNADA')
    AND rp.excluido_em IS NULL AND t.excluido_em IS NULL;
  IF v_status = 'CANCELADA_PELO_PROPRIETARIO'
     OR v_inicio - v_cancelada >= interval '24 hours' THEN
    RETURN v_aprovado;
  END IF;
  RETURN GREATEST(v_aprovado - v_deposito, 0);
END;
$$;

-- Nao permite solicitar estorno acima do limite definido pela RD 005,
-- nem devolver mais dinheiro que o recebido na mesma transacao.
-- Bloqueia pagamento pai para serializar pedidos concorrentes.
CREATE FUNCTION financeiro.juppi_verificar_reembolso()
RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  v_pagamento_id uuid;
  v_reserva_id uuid;
  v_valor_transacao numeric;
  v_aprovado boolean;
  v_existente_reserva numeric;
  v_existente_transacao numeric;
  v_limite numeric;
BEGIN
  IF NEW.status = 'FALHOU' THEN RETURN NEW; END IF;
  SELECT p.id, p.reserva_id, t.valor,
         t.status IN ('APROVADA','ESTORNADA')
    INTO v_pagamento_id, v_reserva_id, v_valor_transacao, v_aprovado
  FROM financeiro.transacoes_pagamento t
    JOIN financeiro.rateios_pagamento rp ON rp.id = t.rateio_id
    JOIN financeiro.pagamentos p ON p.id = rp.pagamento_id
  WHERE t.id = NEW.transacao_id
  FOR UPDATE OF p;
  IF NOT FOUND OR NOT v_aprovado THEN
    RAISE EXCEPTION 'Somente transacoes aprovadas podem ser reembolsadas';
  END IF;
  SELECT COALESCE(SUM(re.valor),0) INTO v_existente_transacao
  FROM financeiro.reembolsos re
  WHERE re.transacao_id = NEW.transacao_id
    AND re.id <> NEW.id AND re.status <> 'FALHOU'
    AND re.excluido_em IS NULL;
  IF v_existente_transacao + NEW.valor > v_valor_transacao THEN
    RAISE EXCEPTION 'Estorno excede o valor da transacao';
  END IF;
  SELECT COALESCE(SUM(re.valor),0) INTO v_existente_reserva
  FROM financeiro.reembolsos re
    JOIN financeiro.transacoes_pagamento t ON t.id = re.transacao_id
    JOIN financeiro.rateios_pagamento rp ON rp.id = t.rateio_id
  WHERE rp.pagamento_id = v_pagamento_id
    AND re.id <> NEW.id AND re.status <> 'FALHOU'
    AND re.excluido_em IS NULL;
  v_limite := financeiro.juppi_limite_reembolso_reserva(v_reserva_id);
  IF v_existente_reserva + NEW.valor > v_limite THEN
    RAISE EXCEPTION 'Estorno excede a politica RD 005: limite %', v_limite;
  END IF;
  IF NEW.status = 'CONCLUIDO' THEN
    NEW.concluido_em := COALESCE(NEW.concluido_em, now());
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER reembolsos_respeitar_politica
BEFORE INSERT OR UPDATE OF transacao_id, valor, status
ON financeiro.reembolsos FOR EACH ROW EXECUTE FUNCTION financeiro.juppi_verificar_reembolso();

-- RF 007: nota apenas entre 1 e 5 e somente apos a reserva concluida,
-- feita por atleta participante e vinculada a arena correta.
CREATE FUNCTION avaliacoes.juppi_validar_avaliacao()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM reservas.reservas r
      JOIN catalogo.quadras q ON q.id = r.quadra_id
      JOIN reservas.participantes_reserva pr ON pr.reserva_id = r.id
                                    AND pr.atleta_id = NEW.atleta_id
    WHERE r.id = NEW.reserva_id AND r.status = 'CONCLUIDA'
      AND r.excluido_em IS NULL
      AND pr.status = 'CONFIRMADO' AND pr.excluido_em IS NULL
      AND q.arena_id = NEW.arena_id
  ) THEN
    RAISE EXCEPTION 'Avaliacao exige partida concluida, participacao e arena correta';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER avaliacoes_validar_reserva
BEFORE INSERT OR UPDATE OF reserva_id, atleta_id, arena_id, nota
ON avaliacoes.avaliacoes FOR EACH ROW EXECUTE FUNCTION avaliacoes.juppi_validar_avaliacao();

-- RF 004 / RF 005: calculo de distancia por coordenadas em graus.
-- Funcao Haversine: util para MVP; testar plano de execucao na RQ 005.
CREATE FUNCTION catalogo.juppi_distancia_km(
  p_latitude_origem numeric, p_longitude_origem numeric,
  p_latitude_destino numeric, p_longitude_destino numeric
)
RETURNS numeric LANGUAGE sql IMMUTABLE STRICT PARALLEL SAFE AS $$
  SELECT round((
    6371.0 * 2.0 * asin(LEAST(1.0, sqrt(
      power(sin(radians((p_latitude_destino - p_latitude_origem)::double precision) / 2.0), 2) +
      cos(radians(p_latitude_origem::double precision)) *
      cos(radians(p_latitude_destino::double precision)) *
      power(sin(radians((p_longitude_destino - p_longitude_origem)::double precision) / 2.0), 2)
    )))
  )::numeric, 2);
$$;

-- Lista quadras publicadas, dentro do raio, aptas para o esporte,
-- no intervalo informado e sem outra ocupacao concorrente.
-- Consultar no backend apos o usuario permitir uso de seu GPS.
CREATE FUNCTION catalogo.juppi_buscar_quadras_disponiveis(
  p_latitude numeric, p_longitude numeric,
  p_inicio timestamptz, p_fim timestamptz,
  p_esporte_id int DEFAULT NULL,
  p_raio_km numeric DEFAULT 20,
  p_preco_min numeric DEFAULT NULL,
  p_preco_max numeric DEFAULT NULL,
  p_bairro varchar DEFAULT NULL
)
RETURNS TABLE (
  quadra_id uuid,
  arena_id uuid,
  nome_arena varchar(100),
  nome_quadra varchar(50),
  distancia_km numeric,
  preco_hora numeric
)
LANGUAGE sql STABLE AS $$
  SELECT q.id, a.id, a.nome, q.nome,
         catalogo.juppi_distancia_km(p_latitude, p_longitude, a.latitude, a.longitude),
         q.preco_base_hora
  FROM catalogo.arenas a JOIN catalogo.quadras q ON q.arena_id = a.id
  WHERE a.situacao_publicacao = 'PUBLICADA'
    AND a.ativa AND a.excluido_em IS NULL
    AND q.ativa AND q.excluido_em IS NULL
    AND p_inicio < p_fim
    AND (p_bairro IS NULL OR lower(a.bairro) = lower(p_bairro))
    AND (p_preco_min IS NULL OR q.preco_base_hora >= p_preco_min)
    AND (p_preco_max IS NULL OR q.preco_base_hora <= p_preco_max)
    AND EXISTS (
      SELECT 1 FROM catalogo.esportes_quadra eq
      WHERE eq.quadra_id = q.id
        AND (p_esporte_id IS NULL OR eq.esporte_id = p_esporte_id)
    )
    AND (p_inicio AT TIME ZONE a.fuso_horario)::date =
        (p_fim AT TIME ZONE a.fuso_horario)::date
    AND EXISTS (
      SELECT 1 FROM catalogo.horarios_quadra h
      WHERE h.quadra_id = q.id AND h.excluido_em IS NULL
        AND h.dia_da_semana =
            EXTRACT(DOW FROM (p_inicio AT TIME ZONE a.fuso_horario))::int
        AND (p_inicio AT TIME ZONE a.fuso_horario)::time >= h.hora_inicio
        AND (p_fim AT TIME ZONE a.fuso_horario)::time <= h.hora_fim
    )
    AND NOT EXISTS (
      SELECT 1 FROM reservas.ocupacoes_quadra oc
      WHERE oc.quadra_id = q.id
        AND tstzrange(oc.inicio_em, oc.fim_em, '[)') &&
            tstzrange(p_inicio, p_fim, '[)')
    )
    AND a.latitude BETWEEN p_latitude - (p_raio_km / 111.0)
                       AND p_latitude + (p_raio_km / 111.0)
    AND a.longitude BETWEEN
        p_longitude - (p_raio_km /
          (111.0 * GREATEST(abs(cos(radians(p_latitude::double precision))), 0.01)))
      AND p_longitude + (p_raio_km /
          (111.0 * GREATEST(abs(cos(radians(p_latitude::double precision))), 0.01)))
    AND catalogo.juppi_distancia_km(p_latitude, p_longitude, a.latitude, a.longitude)
        <= p_raio_km
  ORDER BY 5, 6;
$$;

-- RF 007: consulta pronta de media e quantidade de avaliacoes por arena.
CREATE VIEW avaliacoes.vw_reputacao_arenas AS
  SELECT a.id AS arena_id, a.nome AS nome_arena,
         COUNT(av.id) AS quantidade_avaliacoes,
         round(AVG(av.nota)::numeric, 2) AS nota_media
  FROM catalogo.arenas a
    LEFT JOIN avaliacoes.avaliacoes av ON av.arena_id = a.id AND av.excluido_em IS NULL
  WHERE a.situacao_publicacao = 'PUBLICADA'
    AND a.ativa AND a.excluido_em IS NULL
  GROUP BY a.id, a.nome;

-- Atualizacao automatica de campos de auditoria.
CREATE FUNCTION identidade.juppi_marcar_atualizado_em()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  NEW.atualizado_em := now();
  RETURN NEW;
END;
$$;
CREATE TRIGGER atualizar_usuarios BEFORE UPDATE ON identidade.usuarios FOR EACH ROW EXECUTE FUNCTION identidade.juppi_marcar_atualizado_em();
CREATE TRIGGER atualizar_credenciais_usuarios BEFORE UPDATE ON identidade.credenciais_usuarios FOR EACH ROW EXECUTE FUNCTION identidade.juppi_marcar_atualizado_em();
CREATE TRIGGER atualizar_atletas BEFORE UPDATE ON identidade.atletas FOR EACH ROW EXECUTE FUNCTION identidade.juppi_marcar_atualizado_em();
CREATE TRIGGER atualizar_proprietarios BEFORE UPDATE ON identidade.proprietarios FOR EACH ROW EXECUTE FUNCTION identidade.juppi_marcar_atualizado_em();
CREATE TRIGGER atualizar_arenas BEFORE UPDATE ON catalogo.arenas FOR EACH ROW EXECUTE FUNCTION identidade.juppi_marcar_atualizado_em();
CREATE TRIGGER atualizar_gestores_arena BEFORE UPDATE ON catalogo.gestores_arena FOR EACH ROW EXECUTE FUNCTION identidade.juppi_marcar_atualizado_em();
CREATE TRIGGER atualizar_quadras BEFORE UPDATE ON catalogo.quadras FOR EACH ROW EXECUTE FUNCTION identidade.juppi_marcar_atualizado_em();
CREATE TRIGGER atualizar_horarios_quadra BEFORE UPDATE ON catalogo.horarios_quadra FOR EACH ROW EXECUTE FUNCTION identidade.juppi_marcar_atualizado_em();
CREATE TRIGGER atualizar_reservas BEFORE UPDATE ON reservas.reservas FOR EACH ROW EXECUTE FUNCTION identidade.juppi_marcar_atualizado_em();
CREATE TRIGGER atualizar_participantes_reserva BEFORE UPDATE ON reservas.participantes_reserva FOR EACH ROW EXECUTE FUNCTION identidade.juppi_marcar_atualizado_em();
CREATE TRIGGER atualizar_pagamentos BEFORE UPDATE ON financeiro.pagamentos FOR EACH ROW EXECUTE FUNCTION identidade.juppi_marcar_atualizado_em();
CREATE TRIGGER atualizar_rateios_pagamento BEFORE UPDATE ON financeiro.rateios_pagamento FOR EACH ROW EXECUTE FUNCTION identidade.juppi_marcar_atualizado_em();
CREATE TRIGGER atualizar_transacoes_pagamento BEFORE UPDATE ON financeiro.transacoes_pagamento FOR EACH ROW EXECUTE FUNCTION identidade.juppi_marcar_atualizado_em();
CREATE TRIGGER atualizar_reembolsos BEFORE UPDATE ON financeiro.reembolsos FOR EACH ROW EXECUTE FUNCTION identidade.juppi_marcar_atualizado_em();
CREATE TRIGGER atualizar_avaliacoes BEFORE UPDATE ON avaliacoes.avaliacoes FOR EACH ROW EXECUTE FUNCTION identidade.juppi_marcar_atualizado_em();

-- 09. Observacoes operacionais ------------------------------------------
COMMENT ON TABLE identidade.usuarios_papeis IS
  'Papeis acumulaveis por usuario. Nao permitir ADMINISTRADOR por cadastro publico.';
COMMENT ON TABLE identidade.credenciais_usuarios IS
  'Somente hashes de senha Argon2id. A aplicacao deve fazer rate limiting e proteger cookies.';
COMMENT ON TABLE catalogo.arenas IS
  'Latitude/longitude em graus decimais. So PUBLICADA entra na busca publica.';
COMMENT ON TABLE reservas.reservas IS
  'Pendente bloqueia por 15min; CONFIRMADA depende de dinheiro aprovado via gateway.';
COMMENT ON TABLE reservas.ocupacoes_quadra IS
  'Tabela tecnica mantida por gatilho. Nao realizar INSERT ou UPDATE direto pela aplicacao.';
COMMENT ON TABLE financeiro.reembolsos IS
  'O SQL limita estornos; gateway e backend devem efetivamente transferir o dinheiro.';

-- Fim da migracao V1.

-- =====================================================================
-- CHECKLIST OBRIGATORIO NO BACKEND E NO BANCO EM EXECUCAO
-- =====================================================================
-- 1. Administrador inicial: criar manualmente em processo seguro de bootstrap.
--    Nunca aceitar o papel ADMINISTRADOR do formulario de cadastro.
-- 2. Login: Argon2id, token opaco de alta entropia e hash no banco,
--    cookie HttpOnly/Secure/SameSite, HTTPS, antifraude e bloqueio por IP.
-- 3. Tokens de recuperacao/verificacao: uso unico, expiracao e consumo
--    atomico; revogar sessoes existentes ao redefinir senha.
-- 4. Permissoes: atleta edita apenas seu perfil, proprietario gerencia
--    arenas autorizadas e somente administrador aprova titular/arena.
--    Criar usuario de banco com privilegios minimos; restringir escrita
--    direta em ocupacoes_quadra e em tabelas sensiveis.
-- 5. Geolocalizacao: buscar apenas arenas PUBLICADA e quadras ativas.
--    Ordenar por distancia a partir de latitude/longitude. Testar RQ 005.
-- 6. Gateway: somente webhook autenticado e idempotente pode marcar
--    transacao APROVADA. Criar pagamento/rateio na mesma transacao
--    da reserva e aplicar o percentual de sinal definido pela arena.
-- 7. Agendar SELECT reservas.juppi_expirar_reservas_pendentes(); no backend.
-- 8. Cancelamentos: calcular e solicitar reembolsos permitidos pela
--    RD 005, registrar retorno do gateway e resolver falhas de estorno.
-- 9. RQ 004: testar duas reservas simultaneas no mesmo horario
--    e confirmar que uma delas recebe conflito de exclusao (SQLSTATE 23P01).
-- 10. Restricao deste MVP: nenhuma reserva atravessa a meia-noite
--     local; reagendamento = cancelamento + nova reserva; precificacao
--     dinamica e recorrencia ficam para Parte 2.
-- =====================================================================
