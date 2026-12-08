-- Sprint 3: conclusão/ausência após o término e avaliação única do atleta contratante.
ALTER TABLE reservas.eventos_reserva DROP CONSTRAINT eventos_reserva_tipo_check;
ALTER TABLE reservas.eventos_reserva ADD CONSTRAINT eventos_reserva_tipo_check CHECK(tipo IN(
 'REGISTRO_PRESENCIAL','RECEBIMENTO_DINHEIRO','CANCELAMENTO_PRESENCIAL','CANCELAMENTO_ONLINE_ARENA',
 'ESCOLHA_REEMBOLSO','REEMBOLSO_AUTOMATICO','REMARCACAO','BENEFICIO_RESTAURADO','BENEFICIO_CONSUMIDO','CONCLUSAO','AUSENCIA'));

CREATE OR REPLACE FUNCTION avaliacoes.juppi_validar_avaliacao() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF NOT EXISTS(SELECT 1 FROM reservas.reservas r JOIN catalogo.quadras q ON q.id=r.quadra_id
   WHERE r.id=NEW.reserva_id AND r.atleta_id=NEW.atleta_id AND r.status='CONCLUIDA'
     AND r.fim_em<=clock_timestamp() AND r.excluido_em IS NULL AND q.arena_id=NEW.arena_id) THEN
   RAISE EXCEPTION 'Avaliação exige conclusão após término e atleta contratante' USING ERRCODE='23514';
 END IF;
 RETURN NEW;
END; $$;
CREATE TRIGGER avaliacoes_preservar BEFORE UPDATE OR DELETE ON avaliacoes.avaliacoes
 FOR EACH ROW EXECUTE FUNCTION reservas.juppi_preservar_evento_historico();
CREATE INDEX avaliacoes_listagem_arena ON avaliacoes.avaliacoes(arena_id,criado_em DESC,id) WHERE excluido_em IS NULL;

CREATE OR REPLACE FUNCTION reservas.juppi_validar_recebimento_presencial() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE v_reserva reservas.reservas; v_titular uuid;
BEGIN
  IF TG_OP<>'INSERT' THEN
    RAISE EXCEPTION 'Recebimento é histórico e não pode ser alterado ou apagado' USING ERRCODE='23514';
  END IF;
  SELECT * INTO v_reserva FROM reservas.reservas WHERE id=NEW.reserva_id AND excluido_em IS NULL FOR UPDATE;
  SELECT a.proprietario_id INTO v_titular FROM catalogo.quadras q JOIN catalogo.arenas a ON a.id=q.arena_id WHERE q.id=v_reserva.quadra_id;
  IF v_reserva.id IS NULL OR v_reserva.modalidade_reserva<>'PRESENCIAL' OR v_reserva.status NOT IN ('CONFIRMADA','CONCLUIDA','AUSENCIA')
     OR NEW.recebido_por IS DISTINCT FROM v_titular OR NEW.valor<>v_reserva.preco_total_contratado THEN
    RAISE EXCEPTION 'Quitação integral presencial inválida ou não autorizada' USING ERRCODE='23514';
  END IF;
  NEW.recebido_em:=clock_timestamp();
  RETURN NEW;
END;
$$;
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
       AND NEW.status <> OLD.status AND clock_timestamp() < NEW.fim_em THEN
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
