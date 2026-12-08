-- Acrescenta o fluxo presencial sem converter ou apagar reservas existentes.
ALTER TABLE reservas.reservas ADD COLUMN modalidade_reserva varchar(10) NOT NULL DEFAULT 'ONLINE'
  CHECK (modalidade_reserva IN ('ONLINE','PRESENCIAL'));

CREATE FUNCTION reservas.juppi_preservar_identidade_reserva()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF (NEW.atleta_id,NEW.modalidade_reserva) IS DISTINCT FROM (OLD.atleta_id,OLD.modalidade_reserva) THEN
    RAISE EXCEPTION 'Atleta e modalidade da reserva são imutáveis' USING ERRCODE='23514';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER reservas_preservar_identidade BEFORE UPDATE ON reservas.reservas
FOR EACH ROW EXECUTE FUNCTION reservas.juppi_preservar_identidade_reserva();

CREATE OR REPLACE FUNCTION reservas.juppi_preparar_reserva()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.modalidade_reserva = 'PRESENCIAL' THEN
    IF NEW.expira_em IS NOT NULL OR NEW.percentual_deposito_contratado <> 0
       OR NEW.fim_em - NEW.inicio_em <> interval '60 minutes' THEN
      RAISE EXCEPTION 'Reserva presencial exige 60 minutos, sem expiração ou sinal' USING ERRCODE='23514';
    END IF;
    IF TG_OP = 'INSERT' THEN
      IF NEW.status <> 'SOLICITADA' OR NEW.confirmada_em IS NOT NULL OR NEW.cancelada_em IS NOT NULL THEN
        RAISE EXCEPTION 'Reserva presencial deve iniciar como solicitada' USING ERRCODE='23514';
      END IF;
    ELSE
      IF NEW.status IS DISTINCT FROM OLD.status THEN
        IF OLD.status <> 'SOLICITADA' OR NEW.status NOT IN ('CONFIRMADA','REJEITADA') THEN
          RAISE EXCEPTION 'Transição presencial inválida' USING ERRCODE='23514';
        END IF;
        IF NEW.status = 'REJEITADA' THEN NEW.cancelada_em := now(); END IF;
      END IF;
      IF NEW.status = 'CONFIRMADA' AND OLD.status <> 'CONFIRMADA' THEN
        IF NEW.inicio_em <= now() OR NOT EXISTS (
          SELECT 1 FROM catalogo.quadras q JOIN catalogo.arenas a ON a.id=q.arena_id
          JOIN identidade.proprietarios p ON p.id=a.proprietario_id
          JOIN identidade.usuarios u ON u.id=p.id
          JOIN catalogo.horarios_quadra h ON h.quadra_id=q.id
          WHERE q.id=NEW.quadra_id AND q.ativa AND q.excluido_em IS NULL
          AND a.ativa AND a.excluido_em IS NULL AND a.situacao_publicacao='PUBLICADA'
          AND p.situacao_validacao='APROVADA' AND p.excluido_em IS NULL AND u.ativo AND u.excluido_em IS NULL
          AND h.excluido_em IS NULL
          AND (NEW.inicio_em AT TIME ZONE a.fuso_horario)::date=(NEW.fim_em AT TIME ZONE a.fuso_horario)::date
          AND h.dia_da_semana=extract(dow FROM NEW.inicio_em AT TIME ZONE a.fuso_horario)::int
          AND (NEW.inicio_em AT TIME ZONE a.fuso_horario)::time>=h.hora_inicio
          AND (NEW.fim_em AT TIME ZONE a.fuso_horario)::time<=h.hora_fim
        ) THEN
          RAISE EXCEPTION 'Horário ou arena indisponível na confirmação' USING ERRCODE='23514';
        END IF;
        NEW.confirmada_em := now();
      END IF;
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
  IF NEW.percentual_deposito_contratado <> (CASE WHEN NEW.modalidade_reserva='PRESENCIAL' THEN 0 ELSE v_percentual_deposito END) THEN
    RAISE EXCEPTION 'Percentual contratado difere da regra atual da arena';
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION reservas.juppi_confirmacao_exige_pagamento()
RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE v_id uuid; v_deposito numeric; v_aprovado numeric; v_devolvido numeric;
BEGIN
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

-- Solicitações presenciais não aparecem em ocupacoes_quadra; só a confirmação
-- ativa a restrição de exclusão GiST já criada na V1. O fluxo ONLINE é mantido.
COMMENT ON COLUMN reservas.reservas.modalidade_reserva IS
  'ONLINE preserva o fluxo legado; PRESENCIAL aguarda decisão do proprietário, sem sinal.';

INSERT INTO catalogo.esportes(nome) VALUES
  ('Futebol Society'),('Futsal'),('Vôlei'),('Beach Tennis'),('Padel'),('Basquete')
ON CONFLICT(nome) DO NOTHING;
