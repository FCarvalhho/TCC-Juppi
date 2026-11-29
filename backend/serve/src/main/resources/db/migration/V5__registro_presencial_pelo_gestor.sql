-- Etapa 1: presencial pelo gestor e configuração de antecedência.
-- V1 a V4 permanecem intactas; novos campos históricos ficam nulos nos registros anteriores.
ALTER TABLE reservas.reservas ALTER COLUMN atleta_id DROP NOT NULL;
ALTER TABLE reservas.reservas
  ADD COLUMN registrada_por_usuario_id uuid REFERENCES identidade.usuarios(id),
  ADD COLUMN bloqueada_em timestamptz,
  ADD COLUMN cliente_nome varchar(200),
  ADD COLUMN cliente_cpf varchar(11) CHECK (cliente_cpf IS NULL OR cliente_cpf ~ '^[0-9]{11}$'),
  ADD COLUMN presencial_inicio_imediato boolean NOT NULL DEFAULT false,
  ADD CONSTRAINT reserva_online_exige_atleta CHECK (modalidade_reserva='PRESENCIAL' OR atleta_id IS NOT NULL);

CREATE TABLE catalogo.configuracoes_reserva (
  arena_id uuid PRIMARY KEY REFERENCES catalogo.arenas(id),
  antecedencia_minutos integer NOT NULL DEFAULT 30 CHECK (antecedencia_minutos >= 15),
  alterada_por uuid NOT NULL REFERENCES identidade.usuarios(id),
  alterada_em timestamptz NOT NULL DEFAULT clock_timestamp()
);
CREATE TABLE catalogo.historico_configuracoes_reserva (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  arena_id uuid NOT NULL REFERENCES catalogo.arenas(id),
  antecedencia_anterior integer,
  antecedencia_nova integer NOT NULL CHECK (antecedencia_nova >= 15),
  ator_id uuid NOT NULL REFERENCES identidade.usuarios(id),
  ocorrido_em timestamptz NOT NULL DEFAULT clock_timestamp()
);
CREATE FUNCTION catalogo.juppi_auditar_configuracao_reserva() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NOT EXISTS(SELECT 1 FROM catalogo.arenas a WHERE a.id=NEW.arena_id AND a.proprietario_id=NEW.alterada_por AND a.excluido_em IS NULL) THEN
    RAISE EXCEPTION 'Responsável não autorizado para esta arena' USING ERRCODE='23514';
  END IF;
  INSERT INTO catalogo.historico_configuracoes_reserva(arena_id,antecedencia_anterior,antecedencia_nova,ator_id)
  VALUES(NEW.arena_id,CASE WHEN TG_OP='INSERT' THEN NULL ELSE OLD.antecedencia_minutos END,NEW.antecedencia_minutos,NEW.alterada_por);
  RETURN NEW;
END;
$$;
CREATE TRIGGER configuracoes_reserva_auditar AFTER INSERT OR UPDATE ON catalogo.configuracoes_reserva
FOR EACH ROW EXECUTE FUNCTION catalogo.juppi_auditar_configuracao_reserva();

CREATE TABLE reservas.recebimentos_presenciais (
  reserva_id uuid PRIMARY KEY REFERENCES reservas.reservas(id),
  recebido_por uuid NOT NULL REFERENCES identidade.usuarios(id),
  valor numeric(12,2) NOT NULL CHECK (valor>0),
  recebido_em timestamptz NOT NULL DEFAULT clock_timestamp()
);
CREATE TABLE reservas.eventos_reserva (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reserva_id uuid NOT NULL REFERENCES reservas.reservas(id),
  ator_id uuid NOT NULL REFERENCES identidade.usuarios(id),
  tipo varchar(40) NOT NULL CHECK (tipo IN ('REGISTRO_PRESENCIAL','RECEBIMENTO_DINHEIRO','CANCELAMENTO_PRESENCIAL')),
  motivo varchar(1000),
  ocorrido_em timestamptz NOT NULL DEFAULT clock_timestamp()
);
CREATE INDEX eventos_reserva_historico ON reservas.eventos_reserva(reserva_id,ocorrido_em,id);

CREATE OR REPLACE FUNCTION reservas.juppi_preservar_identidade_reserva()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF (NEW.atleta_id,NEW.modalidade_reserva,NEW.registrada_por_usuario_id,NEW.bloqueada_em,
      NEW.cliente_nome,NEW.cliente_cpf,NEW.presencial_inicio_imediato)
     IS DISTINCT FROM
     (OLD.atleta_id,OLD.modalidade_reserva,OLD.registrada_por_usuario_id,OLD.bloqueada_em,
      OLD.cliente_nome,OLD.cliente_cpf,OLD.presencial_inicio_imediato) THEN
    RAISE EXCEPTION 'Identidade e dados originais da reserva são imutáveis' USING ERRCODE='23514';
  END IF;
  RETURN NEW;
END;
$$;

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
      NEW.confirmada_em := now();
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
  IF NEW.percentual_deposito_contratado <> (CASE WHEN NEW.modalidade_reserva='PRESENCIAL' THEN 0 ELSE v_percentual_deposito END) THEN
    RAISE EXCEPTION 'Percentual contratado difere da regra atual da arena';
  END IF;
  RETURN NEW;
END;
$$;


CREATE OR REPLACE FUNCTION reservas.juppi_incluir_organizador()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.atleta_id IS NOT NULL THEN
    INSERT INTO reservas.participantes_reserva(reserva_id,atleta_id,status,confirmou_em)
    VALUES(NEW.id,NEW.atleta_id,'CONFIRMADO',now()) ON CONFLICT DO NOTHING;
  END IF;
  RETURN NEW;
END;
$$;

CREATE FUNCTION reservas.juppi_auditar_registro_presencial() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.modalidade_reserva='PRESENCIAL' THEN
    INSERT INTO reservas.eventos_reserva(reserva_id,ator_id,tipo)
    VALUES(NEW.id,NEW.registrada_por_usuario_id,'REGISTRO_PRESENCIAL');
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER reservas_auditar_presencial AFTER INSERT ON reservas.reservas
FOR EACH ROW EXECUTE FUNCTION reservas.juppi_auditar_registro_presencial();

CREATE FUNCTION reservas.juppi_validar_recebimento_presencial() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE v_reserva reservas.reservas; v_titular uuid;
BEGIN
  IF TG_OP<>'INSERT' THEN
    RAISE EXCEPTION 'Recebimento é histórico e não pode ser alterado ou apagado' USING ERRCODE='23514';
  END IF;
  SELECT * INTO v_reserva FROM reservas.reservas WHERE id=NEW.reserva_id AND excluido_em IS NULL FOR UPDATE;
  SELECT a.proprietario_id INTO v_titular FROM catalogo.quadras q JOIN catalogo.arenas a ON a.id=q.arena_id WHERE q.id=v_reserva.quadra_id;
  IF v_reserva.id IS NULL OR v_reserva.modalidade_reserva<>'PRESENCIAL' OR v_reserva.status<>'CONFIRMADA'
     OR NEW.recebido_por IS DISTINCT FROM v_titular OR NEW.valor<>v_reserva.preco_total_contratado THEN
    RAISE EXCEPTION 'Quitação integral presencial inválida ou não autorizada' USING ERRCODE='23514';
  END IF;
  NEW.recebido_em:=clock_timestamp();
  RETURN NEW;
END;
$$;
CREATE TRIGGER recebimento_presencial_validar BEFORE INSERT OR UPDATE OR DELETE ON reservas.recebimentos_presenciais
FOR EACH ROW EXECUTE FUNCTION reservas.juppi_validar_recebimento_presencial();

CREATE FUNCTION reservas.juppi_preservar_evento_historico() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'Histórico de auditoria não pode ser alterado ou apagado' USING ERRCODE='23514';
END;
$$;
CREATE TRIGGER eventos_reserva_preservar BEFORE UPDATE OR DELETE ON reservas.eventos_reserva
FOR EACH ROW EXECUTE FUNCTION reservas.juppi_preservar_evento_historico();
CREATE TRIGGER configuracoes_historico_preservar BEFORE UPDATE OR DELETE ON catalogo.historico_configuracoes_reserva
FOR EACH ROW EXECUTE FUNCTION reservas.juppi_preservar_evento_historico();

COMMENT ON COLUMN reservas.reservas.modalidade_reserva IS
  'Novas presenciais: registro direto pelo proprietário autorizado; solicitações anteriores preservadas como legado.';
COMMENT ON TABLE reservas.recebimentos_presenciais IS
  'Quitação integral em dinheiro, distinta de transação de gateway; cancelamento preserva o recebimento histórico.';
