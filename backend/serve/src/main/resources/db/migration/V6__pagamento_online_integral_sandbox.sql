-- Pagamento integral Sandbox em modelo de pagador único; estruturas legadas são preservadas.
ALTER TABLE reservas.reservas ADD COLUMN regra_pagamento varchar(20) NOT NULL DEFAULT 'LEGADO'
  CHECK (regra_pagamento IN ('LEGADO','INTEGRAL_V1'));
ALTER TABLE reservas.reservas ADD CONSTRAINT pagamento_integral_contratado CHECK
  (regra_pagamento='LEGADO' OR (modalidade_reserva='ONLINE' AND percentual_deposito_contratado=100
    AND preco_total_contratado>0 AND fim_em-inicio_em=interval '60 minutes'));
ALTER TABLE reservas.reservas ADD CONSTRAINT reservas_id_atleta UNIQUE(id,atleta_id);

CREATE TABLE financeiro.checkouts_reserva (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reserva_id uuid NOT NULL UNIQUE,
  atleta_id uuid NOT NULL REFERENCES identidade.atletas(id),
  chave_idempotencia uuid NOT NULL,
  metodo varchar(20) NOT NULL CHECK (metodo IN ('PIX','CARTAO_CREDITO')),
  estado varchar(30) NOT NULL DEFAULT 'CRIANDO' CHECK (estado IN
    ('CRIANDO','AGUARDANDO_PAGAMENTO','CRIACAO_INDETERMINADA','FALHA_CRIACAO','EXPIRADO','CONCLUIDO')),
  ambiente varchar(20) NOT NULL DEFAULT 'ASAAS_SANDBOX' CHECK (ambiente='ASAAS_SANDBOX'),
  checkout_externo varchar(150) UNIQUE,
  url_pagamento text,
  expira_em timestamptz NOT NULL,
  criado_em timestamptz NOT NULL DEFAULT clock_timestamp(),
  ultima_sincronizacao timestamptz,
  UNIQUE(atleta_id,chave_idempotencia),
  FOREIGN KEY(reserva_id,atleta_id) REFERENCES reservas.reservas(id,atleta_id)
);
CREATE TABLE financeiro.recebimentos_online (
  id_pagamento_provedor varchar(150) PRIMARY KEY,
  checkout_id uuid NOT NULL REFERENCES financeiro.checkouts_reserva(id),
  valor numeric(12,2) NOT NULL CHECK (valor>0),
  moeda char(3) NOT NULL DEFAULT 'BRL' CHECK (moeda='BRL'),
  metodo varchar(20) NOT NULL CHECK (metodo IN ('PIX','CARTAO_CREDITO')),
  situacao varchar(32) NOT NULL CHECK (situacao IN ('PAGO','REEMBOLSO_PENDENTE','SOLICITANDO_REEMBOLSO',
    'REEMBOLSO_EM_PROCESSAMENTO','REEMBOLSO_INDETERMINADO','REEMBOLSADO')),
  confirmou_reserva boolean NOT NULL,
  motivo_reembolso varchar(1000),
  recebido_em timestamptz NOT NULL DEFAULT clock_timestamp(),
  ultima_tentativa timestamptz,
  reembolsado_em timestamptz
);
CREATE UNIQUE INDEX recebimento_confirmacao_unica ON financeiro.recebimentos_online(checkout_id) WHERE confirmou_reserva;
CREATE INDEX recebimentos_online_reembolsos ON financeiro.recebimentos_online(situacao,ultima_tentativa);
CREATE TABLE financeiro.eventos_asaas (
  id varchar(200) PRIMARY KEY,
  tipo varchar(80) NOT NULL,
  checkout_externo varchar(150),
  cobranca_externa varchar(150),
  referencia_externa varchar(200),
  recebido_em timestamptz NOT NULL DEFAULT clock_timestamp(),
  ultima_tentativa timestamptz,
  tentativas integer NOT NULL DEFAULT 0,
  processado_em timestamptz
);
CREATE INDEX eventos_asaas_pendentes ON financeiro.eventos_asaas(processado_em,ultima_tentativa);
CREATE TABLE financeiro.eventos_pagamento (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  checkout_id uuid NOT NULL REFERENCES financeiro.checkouts_reserva(id),
  ator_id uuid REFERENCES identidade.usuarios(id),
  tipo varchar(60) NOT NULL,
  motivo varchar(1000),
  ocorrido_em timestamptz NOT NULL DEFAULT clock_timestamp()
);
CREATE INDEX eventos_pagamento_historico ON financeiro.eventos_pagamento(checkout_id,ocorrido_em,id);
CREATE TRIGGER eventos_pagamento_preservar BEFORE UPDATE OR DELETE ON financeiro.eventos_pagamento
FOR EACH ROW EXECUTE FUNCTION reservas.juppi_preservar_evento_historico();

CREATE FUNCTION reservas.juppi_preservar_regra_pagamento() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.regra_pagamento IS DISTINCT FROM OLD.regra_pagamento THEN
    RAISE EXCEPTION 'A regra financeira contratada é imutável' USING ERRCODE='23514';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER reservas_regra_financeira_imutavel BEFORE UPDATE OF regra_pagamento ON reservas.reservas
FOR EACH ROW EXECUTE FUNCTION reservas.juppi_preservar_regra_pagamento();

CREATE FUNCTION financeiro.juppi_validar_checkout_integral() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE r reservas.reservas;
BEGIN
  SELECT * INTO r FROM reservas.reservas WHERE id=NEW.reserva_id;
  IF r.regra_pagamento<>'INTEGRAL_V1' OR r.modalidade_reserva<>'ONLINE' OR r.atleta_id IS DISTINCT FROM NEW.atleta_id THEN
    RAISE EXCEPTION 'Checkout incompatível com a reserva integral' USING ERRCODE='23514';
  END IF;
  IF TG_OP='INSERT' AND (r.status<>'PAGAMENTO_PENDENTE' OR NEW.expira_em<>r.expira_em) THEN
    RAISE EXCEPTION 'Checkout exige retenção válida da reserva' USING ERRCODE='23514';
  END IF;
  IF TG_OP='UPDATE' AND ((NEW.id,NEW.reserva_id,NEW.atleta_id,NEW.chave_idempotencia,NEW.metodo,NEW.ambiente,NEW.expira_em)
      IS DISTINCT FROM (OLD.id,OLD.reserva_id,OLD.atleta_id,OLD.chave_idempotencia,OLD.metodo,OLD.ambiente,OLD.expira_em)
      OR (OLD.checkout_externo IS NOT NULL AND NEW.checkout_externo IS DISTINCT FROM OLD.checkout_externo)) THEN
    RAISE EXCEPTION 'Identidade e condições originais do checkout são imutáveis' USING ERRCODE='23514';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER checkouts_integridade BEFORE INSERT OR UPDATE ON financeiro.checkouts_reserva
FOR EACH ROW EXECUTE FUNCTION financeiro.juppi_validar_checkout_integral();

CREATE FUNCTION financeiro.juppi_preservar_recebimento_online() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP='DELETE' THEN RAISE EXCEPTION 'Recebimento não pode ser apagado' USING ERRCODE='23514'; END IF;
  IF (NEW.id_pagamento_provedor,NEW.checkout_id,NEW.valor,NEW.moeda,NEW.metodo,NEW.confirmou_reserva,NEW.recebido_em)
      IS DISTINCT FROM (OLD.id_pagamento_provedor,OLD.checkout_id,OLD.valor,OLD.moeda,OLD.metodo,OLD.confirmou_reserva,OLD.recebido_em)
      OR (OLD.situacao='REEMBOLSADO' AND NEW.situacao<>'REEMBOLSADO') THEN
    RAISE EXCEPTION 'Identidade e valor do recebimento são imutáveis' USING ERRCODE='23514';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER recebimentos_online_preservar BEFORE UPDATE OR DELETE ON financeiro.recebimentos_online
FOR EACH ROW EXECUTE FUNCTION financeiro.juppi_preservar_recebimento_online();

CREATE OR REPLACE FUNCTION reservas.juppi_preparar_reserva()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.modalidade_reserva='PRESENCIAL' THEN
    IF TG_OP='INSERT' AND NEW.presencial_inicio_imediato THEN
      NEW.inicio_em := statement_timestamp();
      NEW.fim_em := NEW.inicio_em + interval '60 minutes';
    END IF;
    IF NEW.expira_em IS NOT NULL OR NEW.percentual_deposito_contratado<>0
       OR NEW.fim_em-NEW.inicio_em<>interval '60 minutes' THEN
      RAISE EXCEPTION 'Presencial exige 60 minutos, sem expiração ou sinal' USING ERRCODE='23514';
    END IF;
    IF TG_OP='INSERT' THEN
      IF NEW.status<>'CONFIRMADA' OR NEW.registrada_por_usuario_id IS NULL OR NEW.cancelada_em IS NOT NULL THEN
        RAISE EXCEPTION 'Presencial deve ser registrada confirmada pelo responsável da arena' USING ERRCODE='23514';
      END IF;
      NEW.bloqueada_em := clock_timestamp();
      NEW.confirmada_em := NEW.bloqueada_em;
    ELSE
      IF NEW.status IS DISTINCT FROM OLD.status THEN
        IF NOT ((OLD.status='SOLICITADA' AND NEW.status IN ('CONFIRMADA','REJEITADA'))
             OR (OLD.status='CONFIRMADA' AND NEW.status IN ('CANCELADA_PELO_PROPRIETARIO','CONCLUIDA','AUSENCIA'))) THEN
          RAISE EXCEPTION 'Transição presencial inválida' USING ERRCODE='23514';
        END IF;
        IF NEW.status IN ('CANCELADA_PELO_PROPRIETARIO','REJEITADA') THEN NEW.cancelada_em:=clock_timestamp(); END IF;
        IF NEW.status IN ('CONCLUIDA','AUSENCIA') AND clock_timestamp()<NEW.fim_em THEN
          RAISE EXCEPTION 'Partida só pode ser concluída após o fim' USING ERRCODE='23514';
        END IF;
      END IF;
    END IF;
    IF TG_OP='INSERT' OR (NEW.status='CONFIRMADA' AND OLD.status='SOLICITADA') THEN
      IF (NEW.inicio_em<=transaction_timestamp() AND NOT (TG_OP='INSERT' AND NEW.presencial_inicio_imediato))
         OR NOT EXISTS (
          SELECT 1 FROM catalogo.quadras q JOIN catalogo.arenas a ON a.id=q.arena_id
          JOIN identidade.proprietarios p ON p.id=a.proprietario_id JOIN identidade.usuarios u ON u.id=p.id
          JOIN catalogo.horarios_quadra h ON h.quadra_id=q.id
          WHERE q.id=NEW.quadra_id AND q.ativa AND q.excluido_em IS NULL
          AND a.ativa AND a.excluido_em IS NULL AND a.situacao_publicacao='PUBLICADA'
          AND p.situacao_validacao='APROVADA' AND p.excluido_em IS NULL AND u.ativo AND u.excluido_em IS NULL
          AND (TG_OP='UPDATE' OR a.proprietario_id=NEW.registrada_por_usuario_id)
          AND h.excluido_em IS NULL
          AND (NEW.inicio_em AT TIME ZONE a.fuso_horario)::date=(NEW.fim_em AT TIME ZONE a.fuso_horario)::date
          AND h.dia_da_semana=extract(dow FROM NEW.inicio_em AT TIME ZONE a.fuso_horario)::int
          AND (NEW.inicio_em AT TIME ZONE a.fuso_horario)::time>=h.hora_inicio
          AND (NEW.fim_em AT TIME ZONE a.fuso_horario)::time<=h.hora_fim
        ) THEN
        RAISE EXCEPTION 'Responsável, horário ou arena indisponível na confirmação' USING ERRCODE='23514';
      END IF;
      IF TG_OP='UPDATE' THEN NEW.confirmada_em:=clock_timestamp(); END IF;
    END IF;
    RETURN NEW;
  END IF;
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
      NEW.confirmada_em := CASE WHEN NEW.regra_pagamento='INTEGRAL_V1' THEN clock_timestamp() ELSE now() END;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION reservas.juppi_verificar_reserva()
RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  v_fuso text;
  v_preco_hora numeric;
  v_percentual_deposito numeric;
  v_inicio_local timestamp;
  v_fim_local timestamp;
  v_total numeric;
  v_antecedencia int;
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
  IF NEW.inicio_em <= now() AND NOT (NEW.modalidade_reserva='PRESENCIAL' AND NEW.presencial_inicio_imediato AND NEW.inicio_em >= transaction_timestamp()) THEN
    RAISE EXCEPTION 'A reserva deve comecar no futuro';
  END IF;
  IF NEW.regra_pagamento='INTEGRAL_V1' THEN
    SELECT COALESCE(c.antecedencia_minutos,30) INTO v_antecedencia FROM catalogo.quadras q
    LEFT JOIN catalogo.configuracoes_reserva c ON c.arena_id=q.arena_id WHERE q.id=NEW.quadra_id;
    IF NEW.inicio_em < clock_timestamp() + make_interval(mins=>v_antecedencia) THEN
      RAISE EXCEPTION 'Antecedência on-line inferior à configuração da arena' USING ERRCODE='23514';
    END IF;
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
  IF NEW.percentual_deposito_contratado <> (CASE WHEN NEW.modalidade_reserva='PRESENCIAL' THEN 0 WHEN NEW.regra_pagamento='INTEGRAL_V1' THEN 100 ELSE v_percentual_deposito END) THEN
    RAISE EXCEPTION 'Percentual contratado difere da regra atual da arena';
  END IF;
  RETURN NEW;
END;
$$;


CREATE OR REPLACE FUNCTION reservas.juppi_confirmacao_exige_pagamento()
RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE v_id uuid; v_deposito numeric; v_aprovado numeric; v_devolvido numeric;
BEGIN
  IF NEW.regra_pagamento='INTEGRAL_V1' THEN
    IF NEW.status<>'CONFIRMADA' OR (TG_OP='UPDATE' AND OLD.status='CONFIRMADA') THEN RETURN NEW; END IF;
    IF NEW.expira_em IS NULL OR clock_timestamp()>=NEW.expira_em OR clock_timestamp()>=NEW.inicio_em THEN
      RAISE EXCEPTION 'Retenção expirada; pagamento deve ser conciliado e devolvido' USING ERRCODE='23514';
    END IF;
    IF NOT EXISTS (
      SELECT 1 FROM financeiro.checkouts_reserva c JOIN financeiro.recebimentos_online p ON p.checkout_id=c.id
      JOIN catalogo.quadras q ON q.id=NEW.quadra_id JOIN catalogo.arenas a ON a.id=q.arena_id
      JOIN identidade.proprietarios titular ON titular.id=a.proprietario_id JOIN identidade.usuarios u ON u.id=titular.id
      WHERE c.reserva_id=NEW.id AND c.atleta_id=NEW.atleta_id AND c.checkout_externo IS NOT NULL
      AND p.confirmou_reserva AND p.situacao='PAGO' AND p.valor=NEW.preco_total_contratado AND p.metodo=c.metodo
      AND q.ativa AND q.excluido_em IS NULL AND a.ativa AND a.excluido_em IS NULL AND a.situacao_publicacao='PUBLICADA'
      AND titular.situacao_validacao='APROVADA' AND titular.excluido_em IS NULL AND u.ativo AND u.excluido_em IS NULL
    ) THEN RAISE EXCEPTION 'Confirmação exige recebimento integral validado no checkout da reserva' USING ERRCODE='23514'; END IF;
    RETURN NEW;
  END IF;
  IF NEW.modalidade_reserva='PRESENCIAL' THEN RETURN NEW; END IF;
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


COMMENT ON TABLE financeiro.checkouts_reserva IS 'Novo fluxo integral de pagador único no Sandbox; pagamentos/rateios/transações antigos permanecem como legado.';
COMMENT ON TABLE financeiro.recebimentos_online IS 'Recebimento bruto validado pela API do provedor; reembolso devolve integralmente esse valor, sem abater taxas.';
