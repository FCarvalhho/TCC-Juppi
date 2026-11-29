-- Sprint 3: duração contratada e cancelamento com devolução parcial.
-- Campos novos permanecem nulos em reservas históricas; não reescrevemos contratos anteriores.
ALTER TABLE reservas.reservas DROP CONSTRAINT pagamento_integral_contratado;
ALTER TABLE reservas.reservas ADD CONSTRAINT pagamento_integral_contratado CHECK
 (regra_pagamento='LEGADO' OR (modalidade_reserva='ONLINE' AND percentual_deposito_contratado=100 AND preco_total_contratado>0));
ALTER TABLE reservas.reservas
 ADD COLUMN unidade_cobranca_contratada varchar(12),
 ADD COLUMN preco_unitario_contratado numeric(10,2),
 ADD COLUMN duracao_contratada_minutos integer,
 ADD COLUMN preco_integral_contratado numeric(10,2);
ALTER TABLE financeiro.recebimentos_online
 ADD COLUMN valor_reembolso numeric(12,2) NOT NULL DEFAULT 0,
 ADD COLUMN valor_devolvido numeric(12,2) NOT NULL DEFAULT 0,
 ADD COLUMN estornos_provedor jsonb NOT NULL DEFAULT '[]'::jsonb;
UPDATE financeiro.recebimentos_online SET
 valor_reembolso=CASE WHEN situacao='PAGO' THEN 0 ELSE valor END,
 valor_devolvido=CASE WHEN situacao='REEMBOLSADO' THEN valor ELSE 0 END;
ALTER TABLE financeiro.recebimentos_online ADD CONSTRAINT reembolso_valores_validos CHECK
 (valor_reembolso BETWEEN 0 AND valor AND valor_devolvido BETWEEN 0 AND valor AND jsonb_typeof(estornos_provedor)='array');

CREATE OR REPLACE FUNCTION reservas.juppi_preparar_reserva()
RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE v_duracao interval;
BEGIN
  v_duracao:=NEW.fim_em-NEW.inicio_em;
  IF NEW.modalidade_reserva='PRESENCIAL' THEN
    IF TG_OP='INSERT' AND NEW.presencial_inicio_imediato THEN
      NEW.inicio_em := statement_timestamp();
      NEW.fim_em := NEW.inicio_em + v_duracao;
    END IF;
    IF NEW.expira_em IS NOT NULL OR NEW.percentual_deposito_contratado<>0 THEN
      RAISE EXCEPTION 'Presencial não admite expiração ou sinal' USING ERRCODE='23514';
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
      IF clock_timestamp()>=NEW.inicio_em THEN
        RAISE EXCEPTION 'Cancelamento online somente antes do início' USING ERRCODE='23514';
      END IF;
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
DECLARE q catalogo.quadras; a catalogo.arenas; v_minutos numeric; v_total numeric; v_antecedencia int;
BEGIN
 IF TG_OP='UPDATE' THEN
   IF (NEW.quadra_id,NEW.esporte_id,NEW.inicio_em,NEW.fim_em,NEW.preco_total_contratado,NEW.percentual_deposito_contratado,
       NEW.unidade_cobranca_contratada,NEW.preco_unitario_contratado,NEW.duracao_contratada_minutos,NEW.preco_integral_contratado)
     IS DISTINCT FROM (OLD.quadra_id,OLD.esporte_id,OLD.inicio_em,OLD.fim_em,OLD.preco_total_contratado,OLD.percentual_deposito_contratado,
       OLD.unidade_cobranca_contratada,OLD.preco_unitario_contratado,OLD.duracao_contratada_minutos,OLD.preco_integral_contratado) THEN
     RAISE EXCEPTION 'Quadra, modalidade, horário e condições contratadas são imutáveis' USING ERRCODE='23514';
   END IF;
   RETURN NEW;
 END IF;
 SELECT * INTO q FROM catalogo.quadras WHERE id=NEW.quadra_id AND ativa AND excluido_em IS NULL;
 SELECT * INTO a FROM catalogo.arenas WHERE id=q.arena_id AND ativa AND excluido_em IS NULL AND situacao_publicacao='PUBLICADA';
 IF a.id IS NULL THEN RAISE EXCEPTION 'Espaço indisponível' USING ERRCODE='23514'; END IF;
 IF NEW.inicio_em<=clock_timestamp() AND NOT (NEW.modalidade_reserva='PRESENCIAL' AND NEW.presencial_inicio_imediato AND NEW.inicio_em>=transaction_timestamp()) THEN
   RAISE EXCEPTION 'Reserva não pode ser retroativa' USING ERRCODE='23514';
 END IF;
 IF (NEW.inicio_em AT TIME ZONE a.fuso_horario)::date NOT BETWEEN (clock_timestamp() AT TIME ZONE a.fuso_horario)::date AND (clock_timestamp() AT TIME ZONE a.fuso_horario)::date+90 THEN
   RAISE EXCEPTION 'Data fora do horizonte de 90 dias' USING ERRCODE='23514';
 END IF;
 IF NEW.regra_pagamento='INTEGRAL_V1' THEN
   SELECT COALESCE((SELECT antecedencia_minutos FROM catalogo.configuracoes_reserva WHERE arena_id=a.id),30) INTO v_antecedencia;
   IF NEW.inicio_em<clock_timestamp()+make_interval(mins=>v_antecedencia) THEN
     RAISE EXCEPTION 'Antecedência insuficiente' USING ERRCODE='23514';
   END IF;
 END IF;
 IF (NEW.inicio_em AT TIME ZONE a.fuso_horario)::date<>(NEW.fim_em AT TIME ZONE a.fuso_horario)::date OR NOT EXISTS(
   SELECT 1 FROM catalogo.horarios_quadra h WHERE h.quadra_id=q.id AND h.excluido_em IS NULL
     AND h.dia_da_semana=extract(dow FROM NEW.inicio_em AT TIME ZONE a.fuso_horario)::int
     AND (NEW.inicio_em AT TIME ZONE a.fuso_horario)::time>=h.hora_inicio
     AND (NEW.fim_em AT TIME ZONE a.fuso_horario)::time<=h.hora_fim) THEN
   RAISE EXCEPTION 'Reserva fora do funcionamento' USING ERRCODE='23514';
 END IF;
 v_minutos:=extract(epoch FROM NEW.fim_em-NEW.inicio_em)/60;
 IF v_minutos<=0 OR mod(v_minutos,1)<>0 OR
   (q.unidade_cobranca='POR_HORA' AND mod(v_minutos,60)<>0) OR
   (q.unidade_cobranca='POR_SESSAO' AND v_minutos<>q.duracao_sessao_minutos) THEN
   RAISE EXCEPTION 'Duração incompatível com a unidade de cobrança' USING ERRCODE='23514';
 END IF;
 v_total:=CASE WHEN q.unidade_cobranca='POR_HORA' THEN q.preco_base_hora*v_minutos/60 ELSE q.preco_sessao END;
 IF NEW.preco_total_contratado<>v_total OR NEW.percentual_deposito_contratado<>
    (CASE WHEN NEW.modalidade_reserva='PRESENCIAL' THEN 0 WHEN NEW.regra_pagamento='INTEGRAL_V1' THEN 100 ELSE a.percentual_regra_deposito END) THEN
   RAISE EXCEPTION 'Preço ou regra financeira divergente' USING ERRCODE='23514';
 END IF;
 NEW.unidade_cobranca_contratada:=q.unidade_cobranca;
 NEW.preco_unitario_contratado:=COALESCE(q.preco_base_hora,q.preco_sessao);
 NEW.duracao_contratada_minutos:=v_minutos::int;
 NEW.preco_integral_contratado:=v_total;
 RETURN NEW;
END; $$;

COMMENT ON COLUMN financeiro.recebimentos_online.valor_reembolso IS 'Obrigação de devolução, integral ou parcial, sem abater taxas. Meio centavo favorece atleta.';
COMMENT ON COLUMN financeiro.recebimentos_online.valor_devolvido IS 'Soma conciliada somente de estornos DONE, preservando o valor bruto original.';
