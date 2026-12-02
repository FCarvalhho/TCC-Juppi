-- Retirada final de preparações fora do MVP. Sem CASCADE e sem exclusão silenciosa de dados.
-- Instalação limpa e atualização de identidades/reservas/financeiro integral são suportadas.
-- Dados de rateio, imagens sem serviço, múltiplos gestores ou participantes terceiros exigem migração específica.
DO $$
DECLARE tabela text; possui boolean;
BEGIN
 FOREACH tabela IN ARRAY ARRAY['financeiro.pagamentos','financeiro.rateios_pagamento','financeiro.transacoes_pagamento','financeiro.reembolsos',
   'catalogo.gestores_arena','catalogo.imagens_arena','catalogo.imagens_quadra','identidade.tokens_verificacao_email'] LOOP
   EXECUTE format('SELECT EXISTS(SELECT 1 FROM %s)',tabela) INTO possui;
   IF possui THEN RAISE EXCEPTION 'Migração MVP interrompida: % contém dados fora do escopo; preservar e migrar separadamente',tabela USING ERRCODE='23514'; END IF;
 END LOOP;
 IF EXISTS(SELECT 1 FROM identidade.atletas WHERE posicao_principal IS NOT NULL OR nivel<>'AMADOR' OR partidas_jogadas<>0 OR pontuacao_presenca<>100)
   OR EXISTS(SELECT 1 FROM identidade.atletas_esportes WHERE nivel<>'AMADOR' OR posicao_preferida IS NOT NULL)
   OR EXISTS(SELECT 1 FROM identidade.proprietarios WHERE identificador_repasse_gateway IS NOT NULL)
   OR EXISTS(SELECT 1 FROM catalogo.quadras WHERE capacidade_maxima IS NOT NULL)
   OR EXISTS(SELECT 1 FROM catalogo.arenas WHERE percentual_regra_deposito<>30) THEN
   RAISE EXCEPTION 'Campos fora do MVP contêm dados específicos; preservar antes de migrar' USING ERRCODE='23514';
 END IF;
 IF EXISTS(SELECT 1 FROM reservas.participantes_reserva p JOIN reservas.reservas r ON r.id=p.reserva_id WHERE p.atleta_id IS DISTINCT FROM r.atleta_id) THEN
   RAISE EXCEPTION 'Participantes terceiros exigem migração específica antes da retirada' USING ERRCODE='23514';
 END IF;
END; $$;

ALTER TABLE reservas.reservas DROP CONSTRAINT pagamento_integral_contratado;
ALTER TABLE reservas.reservas DROP CONSTRAINT reservas_regra_pagamento_check;
ALTER TABLE reservas.reservas RENAME COLUMN percentual_deposito_contratado TO percentual_pagamento_contratado;
ALTER TABLE reservas.reservas RENAME CONSTRAINT reservas_percentual_deposito_contratado_check TO reservas_percentual_pagamento_contratado_check;
ALTER TABLE reservas.reservas ALTER COLUMN regra_pagamento SET DEFAULT 'INTEGRAL_V1';
ALTER TABLE reservas.reservas ADD CONSTRAINT reservas_regra_pagamento_check CHECK(regra_pagamento IN ('LEGADO','INTEGRAL_V1','PRESENCIAL_V1'));
ALTER TABLE reservas.reservas ADD CONSTRAINT pagamento_integral_contratado CHECK(
 regra_pagamento='LEGADO' OR
 (regra_pagamento='PRESENCIAL_V1' AND modalidade_reserva='PRESENCIAL' AND percentual_pagamento_contratado=0) OR
 (regra_pagamento='INTEGRAL_V1' AND modalidade_reserva='ONLINE' AND percentual_pagamento_contratado=100
  AND (preco_total_contratado>0 OR beneficio_id IS NOT NULL OR remarcada_de_id IS NOT NULL)));
COMMENT ON COLUMN reservas.reservas.percentual_pagamento_contratado IS 'MVP: 100 online integral; 0 antecipado no presencial. Percentuais anteriores preservados apenas no histórico LEGADO.';

CREATE OR REPLACE FUNCTION reservas.juppi_verificar_reserva()
RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE q catalogo.quadras; a catalogo.arenas; v_minutos numeric; v_total numeric; v_antecedencia int; v_cobrar numeric; b reservas.beneficios; origem reservas.reservas;
BEGIN
 IF TG_OP='UPDATE' THEN
   IF (NEW.quadra_id,NEW.esporte_id,NEW.inicio_em,NEW.fim_em,NEW.preco_total_contratado,NEW.percentual_pagamento_contratado,
       NEW.unidade_cobranca_contratada,NEW.preco_unitario_contratado,NEW.duracao_contratada_minutos,NEW.preco_integral_contratado,NEW.beneficio_id,NEW.percentual_beneficio_contratado,NEW.remarcada_de_id)
     IS DISTINCT FROM (OLD.quadra_id,OLD.esporte_id,OLD.inicio_em,OLD.fim_em,OLD.preco_total_contratado,OLD.percentual_pagamento_contratado,
       OLD.unidade_cobranca_contratada,OLD.preco_unitario_contratado,OLD.duracao_contratada_minutos,OLD.preco_integral_contratado,OLD.beneficio_id,OLD.percentual_beneficio_contratado,OLD.remarcada_de_id) THEN
     RAISE EXCEPTION 'Quadra, modalidade, horário e condições contratadas são imutáveis' USING ERRCODE='23514';
   END IF;
   RETURN NEW;
 END IF;
 IF NEW.modalidade_reserva='ONLINE' AND NEW.regra_pagamento<>'INTEGRAL_V1' THEN
   RAISE EXCEPTION 'MVP online exige pagamento integral' USING ERRCODE='23514';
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
 IF NEW.remarcada_de_id IS NOT NULL THEN
   SELECT * INTO origem FROM reservas.reservas WHERE id=NEW.remarcada_de_id FOR UPDATE;
   IF NEW.modalidade_reserva<>'ONLINE' OR NEW.beneficio_id IS NOT NULL OR origem.id IS NULL
     OR origem.status<>'CANCELADA_PELO_PROPRIETARIO' OR origem.confirmada_em IS NULL
     OR origem.atleta_id IS DISTINCT FROM NEW.atleta_id OR origem.esporte_id<>NEW.esporte_id
     OR origem.fim_em-origem.inicio_em<>NEW.fim_em-NEW.inicio_em
     OR NOT EXISTS(SELECT 1 FROM catalogo.quadras oq WHERE oq.id=origem.quadra_id AND oq.arena_id=a.id)
     OR NOT EXISTS(SELECT 1 FROM reservas.cancelamentos_arena c WHERE c.reserva_id=origem.id
       AND c.decisao='REMARCADA' AND c.nova_reserva_id=NEW.id AND c.decidida_em<c.prazo_escolha)
     OR NEW.preco_total_contratado<>origem.preco_total_contratado THEN
     RAISE EXCEPTION 'Remarcação exige origem cancelada, equivalência e escolha exclusiva válida' USING ERRCODE='23514';
   END IF;
   IF origem.preco_total_contratado>0 AND NOT EXISTS(
     SELECT 1 FROM financeiro.checkouts_reserva c JOIN financeiro.recebimentos_online r ON r.checkout_id=COALESCE(c.origem_financeira_id,c.id)
     WHERE c.reserva_id=origem.id AND r.confirmou_reserva AND r.situacao='PAGO'
       AND r.valor=origem.preco_total_contratado AND r.valor_reembolso=0 AND r.valor_devolvido=0) THEN
     RAISE EXCEPTION 'Crédito da remarcação indisponível' USING ERRCODE='23514';
   END IF;
   NEW.unidade_cobranca_contratada:=COALESCE(origem.unidade_cobranca_contratada,'POR_HORA');
   NEW.preco_unitario_contratado:=COALESCE(origem.preco_unitario_contratado,round(origem.preco_total_contratado*60/v_minutos,2));
   NEW.duracao_contratada_minutos:=v_minutos::int;
   NEW.preco_integral_contratado:=COALESCE(origem.preco_integral_contratado,origem.preco_total_contratado);
   NEW.percentual_beneficio_contratado:=origem.percentual_beneficio_contratado;
   RETURN NEW;
 END IF;
 v_total:=CASE WHEN q.unidade_cobranca='POR_HORA' THEN q.preco_base_hora*v_minutos/60 ELSE q.preco_sessao END;
 v_cobrar:=v_total;
 NEW.percentual_beneficio_contratado:=0;
 IF NEW.beneficio_id IS NOT NULL THEN
   SELECT * INTO b FROM reservas.beneficios WHERE id=NEW.beneficio_id FOR UPDATE;
   IF b.id IS NULL OR NEW.modalidade_reserva<>'ONLINE' OR b.atleta_id IS DISTINCT FROM NEW.atleta_id OR b.arena_id<>a.id
     OR b.consumida_reserva_id IS NOT NULL OR clock_timestamp()>=b.expira_em OR NEW.inicio_em>b.expira_em
     OR (b.retida_reserva_id IS NOT NULL AND EXISTS(
       SELECT 1 FROM reservas.reservas r WHERE r.id=b.retida_reserva_id AND r.status='PAGAMENTO_PENDENTE' AND r.expira_em>clock_timestamp())) THEN
     RAISE EXCEPTION 'Benefício indisponível, consumido, retido ou fora da validade' USING ERRCODE='23514';
   END IF;
   NEW.percentual_beneficio_contratado:=b.percentual;
   v_cobrar:=round(v_total*(100-b.percentual)/100,2);
   UPDATE reservas.beneficios SET retida_reserva_id=NEW.id WHERE id=b.id;
 END IF;
 IF NEW.preco_total_contratado<>v_cobrar OR NEW.percentual_pagamento_contratado<>
    (CASE WHEN NEW.modalidade_reserva='PRESENCIAL' THEN 0 ELSE 100 END) THEN
   RAISE EXCEPTION 'Preço ou regra financeira divergente' USING ERRCODE='23514';
 END IF;
 NEW.unidade_cobranca_contratada:=q.unidade_cobranca;
 NEW.preco_unitario_contratado:=COALESCE(q.preco_base_hora,q.preco_sessao);
 NEW.duracao_contratada_minutos:=v_minutos::int;
 NEW.preco_integral_contratado:=v_total;
 RETURN NEW;
END; $$;
CREATE OR REPLACE FUNCTION reservas.juppi_preparar_reserva()
RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE v_duracao interval;
BEGIN
  v_duracao:=NEW.fim_em-NEW.inicio_em;
  IF TG_OP='INSERT' AND NEW.modalidade_reserva='PRESENCIAL' THEN NEW.regra_pagamento:='PRESENCIAL_V1'; END IF;
  IF NEW.modalidade_reserva='PRESENCIAL' THEN
    IF TG_OP='INSERT' AND NEW.presencial_inicio_imediato THEN
      NEW.inicio_em := statement_timestamp();
      NEW.fim_em := NEW.inicio_em + v_duracao;
    END IF;
    IF NEW.expira_em IS NOT NULL OR NEW.percentual_pagamento_contratado<>0 THEN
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

CREATE OR REPLACE FUNCTION catalogo.juppi_recurso_tem_pendencias(p_arena uuid,p_quadra uuid DEFAULT NULL)
RETURNS boolean LANGUAGE sql VOLATILE AS $$
 WITH relacionadas AS(
 SELECT r.* FROM reservas.reservas r JOIN catalogo.quadras q ON q.id=r.quadra_id
 WHERE r.excluido_em IS NULL AND q.arena_id=p_arena AND (p_quadra IS NULL OR r.quadra_id=p_quadra))
 SELECT
 EXISTS(SELECT 1 FROM relacionadas r WHERE r.fim_em>clock_timestamp() AND
   (r.status IN ('SOLICITADA','CONFIRMADA') OR (r.status='PAGAMENTO_PENDENTE' AND r.expira_em>clock_timestamp())))
 OR EXISTS(SELECT 1 FROM relacionadas r JOIN financeiro.checkouts_reserva c ON c.reserva_id=r.id WHERE c.estado IN ('CRIANDO','CRIACAO_INDETERMINADA'))
 OR EXISTS(SELECT 1 FROM relacionadas r JOIN financeiro.checkouts_reserva c ON c.reserva_id=r.id
   JOIN financeiro.recebimentos_online p ON p.checkout_id=COALESCE(c.origem_financeira_id,c.id)
   WHERE p.situacao NOT IN ('PAGO','REEMBOLSADO') OR p.valor_reembolso>p.valor_devolvido)
 OR EXISTS(SELECT 1 FROM relacionadas r JOIN reservas.cancelamentos_arena c ON c.reserva_id=r.id WHERE c.decisao='AGUARDANDO')
 OR EXISTS(SELECT 1 FROM relacionadas r WHERE r.modalidade_reserva='PRESENCIAL' AND r.status IN ('CONFIRMADA','CONCLUIDA','AUSENCIA')
   AND NOT EXISTS(SELECT 1 FROM reservas.recebimentos_presenciais p WHERE p.reserva_id=r.id));
$$;
CREATE OR REPLACE FUNCTION identidade.juppi_perfil_tem_pendencias(p_usuario uuid,p_perfil identidade.papel_usuario)
RETURNS boolean LANGUAGE plpgsql AS $$
BEGIN
 IF p_perfil='PROPRIETARIO' THEN
   RETURN EXISTS(SELECT 1 FROM catalogo.arenas a WHERE a.proprietario_id=p_usuario AND catalogo.juppi_recurso_tem_pendencias(a.id));
 ELSIF p_perfil='ATLETA' THEN
   RETURN EXISTS(SELECT 1 FROM reservas.reservas r WHERE r.atleta_id=p_usuario AND r.excluido_em IS NULL AND (
     (r.fim_em>clock_timestamp() AND (r.status='CONFIRMADA' OR (r.status='PAGAMENTO_PENDENTE' AND r.expira_em>clock_timestamp())))
     OR EXISTS(SELECT 1 FROM financeiro.checkouts_reserva c LEFT JOIN financeiro.recebimentos_online p ON p.checkout_id=COALESCE(c.origem_financeira_id,c.id)
       WHERE c.reserva_id=r.id AND (c.estado IN ('CRIANDO','CRIACAO_INDETERMINADA') OR p.situacao NOT IN ('PAGO','REEMBOLSADO') OR p.valor_reembolso>p.valor_devolvido))
     OR EXISTS(SELECT 1 FROM reservas.cancelamentos_arena c WHERE c.reserva_id=r.id AND c.decisao='AGUARDANDO')));
 END IF;
 RAISE EXCEPTION 'Perfil inválido' USING ERRCODE='23514';
END; $$;


DROP TABLE financeiro.reembolsos;
DROP TABLE financeiro.transacoes_pagamento;
DROP TABLE financeiro.rateios_pagamento;
DROP TABLE financeiro.pagamentos;
DROP FUNCTION financeiro.juppi_validar_rateios_diferidos();
DROP FUNCTION financeiro.juppi_conferir_rateios(uuid);
DROP FUNCTION financeiro.juppi_validar_pagamento();
DROP FUNCTION financeiro.juppi_preparar_transacao_gateway();
DROP FUNCTION financeiro.juppi_conferir_cota_diferida();
DROP FUNCTION financeiro.juppi_conferir_cota(uuid);
DROP FUNCTION financeiro.juppi_verificar_reembolso();
DROP FUNCTION financeiro.juppi_limite_reembolso_reserva(uuid);
DROP TYPE financeiro.status_pagamento;
DROP TYPE financeiro.status_rateio_pagamento;
DROP TYPE financeiro.status_transacao;
DROP TYPE financeiro.status_reembolso;
DROP TYPE financeiro.metodo_pagamento;
DROP TRIGGER reservas_adicionar_organizador ON reservas.reservas;
DROP FUNCTION reservas.juppi_incluir_organizador();
DROP TABLE reservas.participantes_reserva;
DROP TYPE reservas.status_participacao_reserva;
DROP TABLE catalogo.gestores_arena;
DROP TABLE catalogo.imagens_arena;
DROP TABLE catalogo.imagens_quadra;
DROP TABLE identidade.tokens_verificacao_email;
DROP TYPE identidade.finalidade_verificacao_email;
ALTER TABLE identidade.atletas DROP COLUMN posicao_principal,DROP COLUMN nivel,DROP COLUMN partidas_jogadas,DROP COLUMN pontuacao_presenca;
ALTER TABLE identidade.atletas_esportes DROP COLUMN nivel,DROP COLUMN posicao_preferida;
DROP TYPE identidade.nivel_atleta;
ALTER TABLE identidade.proprietarios DROP COLUMN identificador_repasse_gateway;
ALTER TABLE catalogo.quadras DROP COLUMN capacidade_maxima;
ALTER TABLE catalogo.arenas DROP COLUMN percentual_regra_deposito;
DROP FUNCTION catalogo.juppi_buscar_quadras_disponiveis(numeric,numeric,timestamptz,timestamptz,int,numeric,numeric,numeric,varchar);
COMMENT ON SCHEMA financeiro IS 'MVP: pagamento integral por pagador único, conciliação e devolução integral ou parcial; sem split, sinal ou repasse.';
