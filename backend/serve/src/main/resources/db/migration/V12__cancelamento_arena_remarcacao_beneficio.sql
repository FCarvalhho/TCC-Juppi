-- Sprint 3: cancelamento da arena, remarcação e benefício de uso único.
CREATE TABLE reservas.cancelamentos_arena (
 reserva_id uuid PRIMARY KEY REFERENCES reservas.reservas(id),
 responsavel_id uuid NOT NULL REFERENCES identidade.usuarios(id),
 motivo varchar(1000) NOT NULL CHECK (length(btrim(motivo))>0),
 cancelada_em timestamptz NOT NULL DEFAULT clock_timestamp(),
 prazo_escolha timestamptz NOT NULL,
 percentual_beneficio numeric(5,2) CHECK (percentual_beneficio BETWEEN 25 AND 100),
 validade_semanas int NOT NULL DEFAULT 4 CHECK (validade_semanas BETWEEN 1 AND 4),
 decisao varchar(12) NOT NULL DEFAULT 'AGUARDANDO' CHECK (decisao IN ('AGUARDANDO','REEMBOLSO','REMARCADA')),
 decidida_em timestamptz,
 automatica boolean NOT NULL DEFAULT false,
 nova_reserva_id uuid UNIQUE REFERENCES reservas.reservas(id) DEFERRABLE INITIALLY DEFERRED,
 CHECK(prazo_escolha>cancelada_em),
 CHECK((decisao='AGUARDANDO' AND decidida_em IS NULL AND nova_reserva_id IS NULL AND NOT automatica)
   OR (decisao='REEMBOLSO' AND decidida_em IS NOT NULL AND nova_reserva_id IS NULL)
   OR (decisao='REMARCADA' AND decidida_em IS NOT NULL AND nova_reserva_id IS NOT NULL AND NOT automatica))
);
CREATE INDEX escolhas_cancelamento_pendentes ON reservas.cancelamentos_arena(prazo_escolha) WHERE decisao='AGUARDANDO';
CREATE TABLE reservas.beneficios (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 arena_id uuid NOT NULL REFERENCES catalogo.arenas(id),
 atleta_id uuid NOT NULL REFERENCES identidade.atletas(id),
 reserva_origem_id uuid NOT NULL UNIQUE REFERENCES reservas.reservas(id),
 percentual numeric(5,2) NOT NULL CHECK(percentual BETWEEN 25 AND 100),
 concedido_em timestamptz NOT NULL,
 expira_em timestamptz NOT NULL CHECK(expira_em>concedido_em),
 retida_reserva_id uuid UNIQUE REFERENCES reservas.reservas(id) DEFERRABLE INITIALLY DEFERRED,
 consumida_reserva_id uuid UNIQUE REFERENCES reservas.reservas(id),
 consumida_em timestamptz,
 CHECK ((consumida_reserva_id IS NULL)=(consumida_em IS NULL)),
 CHECK (consumida_reserva_id IS NULL OR retida_reserva_id IS NULL)
);
CREATE INDEX beneficios_do_atleta ON reservas.beneficios(atleta_id,concedido_em DESC,id);
ALTER TABLE reservas.reservas
 ADD COLUMN beneficio_id uuid REFERENCES reservas.beneficios(id),
 ADD COLUMN percentual_beneficio_contratado numeric(5,2) NOT NULL DEFAULT 0 CHECK(percentual_beneficio_contratado BETWEEN 0 AND 100),
 ADD COLUMN remarcada_de_id uuid UNIQUE REFERENCES reservas.reservas(id);
ALTER TABLE reservas.reservas DROP CONSTRAINT pagamento_integral_contratado;
ALTER TABLE reservas.reservas ADD CONSTRAINT pagamento_integral_contratado CHECK(
 regra_pagamento='LEGADO' OR (modalidade_reserva='ONLINE' AND percentual_deposito_contratado=100
 AND (preco_total_contratado>0 OR beneficio_id IS NOT NULL OR remarcada_de_id IS NOT NULL)));
ALTER TABLE financeiro.checkouts_reserva
 ALTER COLUMN metodo DROP NOT NULL,
 ADD COLUMN origem_financeira_id uuid REFERENCES financeiro.checkouts_reserva(id);
ALTER TABLE reservas.eventos_reserva ALTER COLUMN ator_id DROP NOT NULL;
ALTER TABLE reservas.eventos_reserva DROP CONSTRAINT eventos_reserva_tipo_check;
ALTER TABLE reservas.eventos_reserva ADD CONSTRAINT eventos_reserva_tipo_check CHECK(tipo IN(
 'REGISTRO_PRESENCIAL','RECEBIMENTO_DINHEIRO','CANCELAMENTO_PRESENCIAL','CANCELAMENTO_ONLINE_ARENA',
 'ESCOLHA_REEMBOLSO','REEMBOLSO_AUTOMATICO','REMARCACAO','BENEFICIO_RESTAURADO','BENEFICIO_CONSUMIDO'));

CREATE FUNCTION reservas.juppi_validar_cancelamento_arena() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE r reservas.reservas; titular uuid;
BEGIN
 IF TG_OP='DELETE' THEN RAISE EXCEPTION 'Cancelamento é histórico' USING ERRCODE='23514'; END IF;
 SELECT * INTO r FROM reservas.reservas WHERE id=NEW.reserva_id FOR UPDATE;
 SELECT a.proprietario_id INTO titular FROM catalogo.quadras q JOIN catalogo.arenas a ON a.id=q.arena_id WHERE q.id=r.quadra_id;
 IF TG_OP='INSERT' THEN
   IF r.modalidade_reserva<>'ONLINE' OR r.status<>'CONFIRMADA' OR clock_timestamp()>=r.inicio_em
     OR titular IS DISTINCT FROM NEW.responsavel_id OR NOT EXISTS(SELECT 1 FROM financeiro.checkouts_reserva c WHERE c.reserva_id=r.id) THEN
     RAISE EXCEPTION 'Cancelamento online exige responsável e reserva confirmada antes do início' USING ERRCODE='23514';
   END IF;
   NEW.cancelada_em:=clock_timestamp();NEW.prazo_escolha:=NEW.cancelada_em+interval '7 days';
   NEW.decisao:='AGUARDANDO';NEW.decidida_em:=NULL;NEW.nova_reserva_id:=NULL;NEW.automatica:=false;
   IF NEW.cancelada_em>=r.inicio_em-interval '6 hours' THEN
     IF NEW.percentual_beneficio IS NULL THEN RAISE EXCEPTION 'Informe o percentual compensatório' USING ERRCODE='23514'; END IF;
   ELSE NEW.percentual_beneficio:=NULL;
   END IF;
 ELSE
   IF (NEW.reserva_id,NEW.responsavel_id,NEW.motivo,NEW.cancelada_em,NEW.prazo_escolha,NEW.percentual_beneficio,NEW.validade_semanas)
      IS DISTINCT FROM (OLD.reserva_id,OLD.responsavel_id,OLD.motivo,OLD.cancelada_em,OLD.prazo_escolha,OLD.percentual_beneficio,OLD.validade_semanas)
      OR OLD.decisao<>'AGUARDANDO' OR NEW.decisao='AGUARDANDO' OR r.status<>'CANCELADA_PELO_PROPRIETARIO' THEN
     RAISE EXCEPTION 'Cancelamento ou decisão imutável' USING ERRCODE='23514';
   END IF;
   IF (NEW.automatica AND (NEW.decisao<>'REEMBOLSO' OR clock_timestamp()<NEW.prazo_escolha))
     OR (NOT NEW.automatica AND clock_timestamp()>=NEW.prazo_escolha) THEN
     RAISE EXCEPTION 'Escolha fora do prazo ou automação antecipada' USING ERRCODE='23514';
   END IF;
   NEW.decidida_em:=clock_timestamp();
 END IF;
 RETURN NEW;
END; $$;
CREATE TRIGGER cancelamentos_arena_validar BEFORE INSERT OR UPDATE OR DELETE ON reservas.cancelamentos_arena
 FOR EACH ROW EXECUTE FUNCTION reservas.juppi_validar_cancelamento_arena();

CREATE FUNCTION reservas.juppi_conceder_beneficio_cancelamento() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF NEW.percentual_beneficio IS NOT NULL THEN
   INSERT INTO reservas.beneficios(arena_id,atleta_id,reserva_origem_id,percentual,concedido_em,expira_em)
   SELECT a.id,r.atleta_id,r.id,NEW.percentual_beneficio,NEW.cancelada_em,
     ((NEW.cancelada_em AT TIME ZONE a.fuso_horario)+make_interval(weeks=>NEW.validade_semanas)) AT TIME ZONE a.fuso_horario
   FROM reservas.reservas r JOIN catalogo.quadras q ON q.id=r.quadra_id JOIN catalogo.arenas a ON a.id=q.arena_id WHERE r.id=NEW.reserva_id;
 END IF;
 RETURN NEW;
END; $$;
CREATE TRIGGER cancelamentos_arena_beneficio AFTER INSERT ON reservas.cancelamentos_arena
 FOR EACH ROW EXECUTE FUNCTION reservas.juppi_conceder_beneficio_cancelamento();

CREATE FUNCTION reservas.juppi_exigir_escolha_no_cancelamento() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF NEW.modalidade_reserva='ONLINE' AND NEW.regra_pagamento='INTEGRAL_V1'
   AND OLD.status='CONFIRMADA' AND NEW.status='CANCELADA_PELO_PROPRIETARIO'
   AND NOT EXISTS(SELECT 1 FROM reservas.cancelamentos_arena c WHERE c.reserva_id=NEW.id) THEN
   RAISE EXCEPTION 'Cancelamento da arena exige registro da escolha e compensação' USING ERRCODE='23514';
 END IF;
 RETURN NEW;
END; $$;
CREATE TRIGGER reservas_cancelamento_arena_registrado BEFORE UPDATE OF status ON reservas.reservas
 FOR EACH ROW EXECUTE FUNCTION reservas.juppi_exigir_escolha_no_cancelamento();

CREATE FUNCTION reservas.juppi_conferir_cancelamento_registrado() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF NOT EXISTS(SELECT 1 FROM reservas.reservas WHERE id=NEW.reserva_id AND status='CANCELADA_PELO_PROPRIETARIO') THEN
   RAISE EXCEPTION 'Registro de cancelamento exige reserva cancelada na mesma transação' USING ERRCODE='23514';
 END IF;
 RETURN NEW;
END; $$;
CREATE CONSTRAINT TRIGGER cancelamento_sincronizado AFTER INSERT ON reservas.cancelamentos_arena
 DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION reservas.juppi_conferir_cancelamento_registrado();

CREATE FUNCTION reservas.juppi_preservar_beneficio() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF TG_OP='DELETE' THEN RAISE EXCEPTION 'Benefício é histórico' USING ERRCODE='23514'; END IF;
 IF (NEW.id,NEW.arena_id,NEW.atleta_id,NEW.reserva_origem_id,NEW.percentual,NEW.concedido_em,NEW.expira_em)
    IS DISTINCT FROM (OLD.id,OLD.arena_id,OLD.atleta_id,OLD.reserva_origem_id,OLD.percentual,OLD.concedido_em,OLD.expira_em) THEN
   RAISE EXCEPTION 'Condições do benefício são imutáveis' USING ERRCODE='23514';
 END IF;
 RETURN NEW;
END; $$;
CREATE TRIGGER beneficios_preservar BEFORE UPDATE OR DELETE ON reservas.beneficios
 FOR EACH ROW EXECUTE FUNCTION reservas.juppi_preservar_beneficio();

CREATE FUNCTION reservas.juppi_atualizar_uso_beneficio() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF NEW.beneficio_id IS NULL THEN RETURN NEW; END IF;
 IF NEW.status='CONFIRMADA' AND OLD.status='PAGAMENTO_PENDENTE' THEN
   UPDATE reservas.beneficios SET consumida_reserva_id=NEW.id,consumida_em=clock_timestamp(),retida_reserva_id=NULL
    WHERE id=NEW.beneficio_id AND retida_reserva_id=NEW.id AND consumida_reserva_id IS NULL;
   IF NOT FOUND THEN RAISE EXCEPTION 'Benefício não está retido para esta reserva' USING ERRCODE='23514'; END IF;
   INSERT INTO reservas.eventos_reserva(reserva_id,ator_id,tipo) VALUES(NEW.id,NEW.atleta_id,'BENEFICIO_CONSUMIDO');
 ELSIF NEW.status='CANCELADA_PELO_PROPRIETARIO' AND OLD.status='CONFIRMADA' THEN
   UPDATE reservas.beneficios SET consumida_reserva_id=NULL,consumida_em=NULL,retida_reserva_id=NULL
    WHERE id=NEW.beneficio_id AND consumida_reserva_id=NEW.id;
   INSERT INTO reservas.eventos_reserva(reserva_id,ator_id,tipo) VALUES(NEW.id,NULL,'BENEFICIO_RESTAURADO');
 ELSIF OLD.status='PAGAMENTO_PENDENTE' AND NEW.status IN ('EXPIRADA','CANCELADA_PELO_ATLETA','CANCELADA_PELO_PROPRIETARIO') THEN
   UPDATE reservas.beneficios SET retida_reserva_id=NULL WHERE id=NEW.beneficio_id AND retida_reserva_id=NEW.id;
 END IF;
 RETURN NEW;
END; $$;
CREATE TRIGGER reservas_uso_beneficio AFTER UPDATE OF status ON reservas.reservas
 FOR EACH ROW EXECUTE FUNCTION reservas.juppi_atualizar_uso_beneficio();

CREATE OR REPLACE FUNCTION reservas.juppi_verificar_reserva()
RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE q catalogo.quadras; a catalogo.arenas; v_minutos numeric; v_total numeric; v_antecedencia int; v_cobrar numeric; b reservas.beneficios; origem reservas.reservas;
BEGIN
 IF TG_OP='UPDATE' THEN
   IF (NEW.quadra_id,NEW.esporte_id,NEW.inicio_em,NEW.fim_em,NEW.preco_total_contratado,NEW.percentual_deposito_contratado,
       NEW.unidade_cobranca_contratada,NEW.preco_unitario_contratado,NEW.duracao_contratada_minutos,NEW.preco_integral_contratado,NEW.beneficio_id,NEW.percentual_beneficio_contratado,NEW.remarcada_de_id)
     IS DISTINCT FROM (OLD.quadra_id,OLD.esporte_id,OLD.inicio_em,OLD.fim_em,OLD.preco_total_contratado,OLD.percentual_deposito_contratado,
       OLD.unidade_cobranca_contratada,OLD.preco_unitario_contratado,OLD.duracao_contratada_minutos,OLD.preco_integral_contratado,OLD.beneficio_id,OLD.percentual_beneficio_contratado,OLD.remarcada_de_id) THEN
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
 IF NEW.preco_total_contratado<>v_cobrar OR NEW.percentual_deposito_contratado<>
    (CASE WHEN NEW.modalidade_reserva='PRESENCIAL' THEN 0 WHEN NEW.regra_pagamento='INTEGRAL_V1' THEN 100 ELSE a.percentual_regra_deposito END) THEN
   RAISE EXCEPTION 'Preço ou regra financeira divergente' USING ERRCODE='23514';
 END IF;
 NEW.unidade_cobranca_contratada:=q.unidade_cobranca;
 NEW.preco_unitario_contratado:=COALESCE(q.preco_base_hora,q.preco_sessao);
 NEW.duracao_contratada_minutos:=v_minutos::int;
 NEW.preco_integral_contratado:=v_total;
 RETURN NEW;
END; $$;

CREATE OR REPLACE FUNCTION reservas.juppi_confirmacao_exige_pagamento() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF NEW.modalidade_reserva='PRESENCIAL' OR NEW.status<>'CONFIRMADA' OR (TG_OP='UPDATE' AND OLD.status='CONFIRMADA') THEN RETURN NEW; END IF;
 IF NEW.regra_pagamento<>'INTEGRAL_V1' THEN RAISE EXCEPTION 'Fluxo financeiro legado não confirma novas reservas'; END IF;
 IF NEW.expira_em IS NULL OR clock_timestamp()>=NEW.expira_em OR clock_timestamp()>=NEW.inicio_em THEN
   RAISE EXCEPTION 'Retenção expirada' USING ERRCODE='23514';
 END IF;
 IF NOT EXISTS(SELECT 1 FROM catalogo.quadras q JOIN catalogo.arenas a ON a.id=q.arena_id
   JOIN identidade.proprietarios p ON p.id=a.proprietario_id JOIN identidade.usuarios u ON u.id=p.id
   WHERE q.id=NEW.quadra_id AND q.ativa AND q.excluido_em IS NULL AND a.ativa AND a.excluido_em IS NULL
   AND a.situacao_publicacao='PUBLICADA' AND p.situacao_validacao='APROVADA' AND p.excluido_em IS NULL AND u.ativo AND u.excluido_em IS NULL) THEN
   RAISE EXCEPTION 'Catálogo indisponível na confirmação' USING ERRCODE='23514';
 END IF;
 IF NEW.remarcada_de_id IS NOT NULL THEN
   IF NOT EXISTS(SELECT 1 FROM reservas.cancelamentos_arena t JOIN financeiro.checkouts_reserva c ON c.reserva_id=NEW.id
     JOIN financeiro.checkouts_reserva origem ON origem.reserva_id=NEW.remarcada_de_id
     WHERE t.reserva_id=NEW.remarcada_de_id AND t.decisao='REMARCADA' AND t.nova_reserva_id=NEW.id
       AND c.origem_financeira_id=COALESCE(origem.origem_financeira_id,origem.id)) THEN
     RAISE EXCEPTION 'Confirmação exige crédito exclusivo da remarcação' USING ERRCODE='23514';
   END IF;
 ELSIF NEW.preco_total_contratado=0 THEN
   IF NOT EXISTS(SELECT 1 FROM reservas.beneficios b JOIN financeiro.checkouts_reserva c ON c.reserva_id=NEW.id
     WHERE b.id=NEW.beneficio_id AND b.percentual=100 AND NEW.percentual_beneficio_contratado=100
       AND b.retida_reserva_id=NEW.id AND b.consumida_reserva_id IS NULL) THEN
     RAISE EXCEPTION 'Confirmação sem cobrança exige benefício de 100%%' USING ERRCODE='23514';
   END IF;
 ELSIF NOT EXISTS(SELECT 1 FROM financeiro.checkouts_reserva c JOIN financeiro.recebimentos_online p ON p.checkout_id=c.id
   WHERE c.reserva_id=NEW.id AND c.atleta_id=NEW.atleta_id AND c.checkout_externo IS NOT NULL
     AND p.confirmou_reserva AND p.situacao='PAGO' AND p.valor=NEW.preco_total_contratado AND p.metodo=c.metodo AND p.valor_devolvido=0) THEN
   RAISE EXCEPTION 'Confirmação exige recebimento integral validado' USING ERRCODE='23514';
 END IF;
 RETURN NEW;
END; $$;

CREATE OR REPLACE FUNCTION financeiro.juppi_validar_checkout_integral() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE r reservas.reservas; origem uuid;
BEGIN
 SELECT * INTO r FROM reservas.reservas WHERE id=NEW.reserva_id;
 IF r.regra_pagamento<>'INTEGRAL_V1' OR r.modalidade_reserva<>'ONLINE' OR r.atleta_id IS DISTINCT FROM NEW.atleta_id
   OR (r.preco_total_contratado>0 AND NEW.metodo IS NULL) THEN
   RAISE EXCEPTION 'Checkout incompatível com o contrato' USING ERRCODE='23514';
 END IF;
 IF TG_OP='INSERT' THEN
   IF r.status<>'PAGAMENTO_PENDENTE' OR NEW.expira_em<>r.expira_em THEN RAISE EXCEPTION 'Checkout exige retenção válida' USING ERRCODE='23514'; END IF;
   IF r.remarcada_de_id IS NOT NULL THEN
     SELECT COALESCE(origem_financeira_id,id) INTO origem FROM financeiro.checkouts_reserva WHERE reserva_id=r.remarcada_de_id;
     IF origem IS DISTINCT FROM NEW.origem_financeira_id THEN RAISE EXCEPTION 'Origem financeira divergente' USING ERRCODE='23514'; END IF;
   ELSIF NEW.origem_financeira_id IS NOT NULL THEN RAISE EXCEPTION 'Crédito disponível somente para remarcação' USING ERRCODE='23514';
   END IF;
 ELSE
   IF (NEW.id,NEW.reserva_id,NEW.atleta_id,NEW.chave_idempotencia,NEW.metodo,NEW.ambiente,NEW.expira_em,NEW.origem_financeira_id)
      IS DISTINCT FROM (OLD.id,OLD.reserva_id,OLD.atleta_id,OLD.chave_idempotencia,OLD.metodo,OLD.ambiente,OLD.expira_em,OLD.origem_financeira_id)
      OR (OLD.checkout_externo IS NOT NULL AND NEW.checkout_externo IS DISTINCT FROM OLD.checkout_externo) THEN
     RAISE EXCEPTION 'Condições do checkout são imutáveis' USING ERRCODE='23514';
   END IF;
 END IF;
 RETURN NEW;
END; $$;

CREATE OR REPLACE FUNCTION identidade.juppi_perfil_tem_pendencias(p_usuario uuid,p_perfil identidade.papel_usuario)
RETURNS boolean LANGUAGE plpgsql AS $$
DECLARE v_pendente boolean;
BEGIN
  IF p_perfil NOT IN ('ATLETA','PROPRIETARIO') THEN
    RAISE EXCEPTION 'Perfil inválido para consulta de pendências' USING ERRCODE='23514';
  END IF;
  WITH relacionadas AS (
    SELECT r.* FROM reservas.reservas r JOIN catalogo.quadras q ON q.id=r.quadra_id
    JOIN catalogo.arenas a ON a.id=q.arena_id
    WHERE r.excluido_em IS NULL AND (
      (p_perfil='PROPRIETARIO' AND a.proprietario_id=p_usuario)
      OR (p_perfil='ATLETA' AND (r.atleta_id=p_usuario OR EXISTS (
        SELECT 1 FROM financeiro.rateios_pagamento rp
        LEFT JOIN financeiro.transacoes_pagamento t ON t.rateio_id=rp.id AND t.excluido_em IS NULL
        WHERE rp.reserva_id=r.id AND rp.excluido_em IS NULL
          AND (rp.atleta_id=p_usuario OR t.pagador_usuario_id=p_usuario)
      )))
    )
  )
  SELECT
    EXISTS(SELECT 1 FROM relacionadas r WHERE r.fim_em>clock_timestamp() AND
      (r.status IN ('SOLICITADA','CONFIRMADA') OR
       (r.status='PAGAMENTO_PENDENTE' AND r.expira_em>clock_timestamp())))
    OR EXISTS(SELECT 1 FROM relacionadas r JOIN financeiro.checkouts_reserva c ON c.reserva_id=r.id
      WHERE c.estado IN ('CRIANDO','CRIACAO_INDETERMINADA'))
    OR EXISTS(SELECT 1 FROM relacionadas r JOIN financeiro.checkouts_reserva c ON c.reserva_id=r.id
      JOIN financeiro.recebimentos_online p ON p.checkout_id=c.id
      WHERE p.situacao NOT IN ('PAGO','REEMBOLSADO')
        OR (p.situacao='PAGO' AND p.valor_reembolso>p.valor_devolvido))
    OR EXISTS(SELECT 1 FROM relacionadas r JOIN reservas.cancelamentos_arena t ON t.reserva_id=r.id WHERE t.decisao='AGUARDANDO')
    OR EXISTS(SELECT 1 FROM relacionadas r WHERE r.modalidade_reserva='PRESENCIAL'
      AND r.status IN ('CONFIRMADA','CONCLUIDA','AUSENCIA') AND r.preco_total_contratado>0
      AND NOT EXISTS(SELECT 1 FROM reservas.recebimentos_presenciais p WHERE p.reserva_id=r.id))
    OR EXISTS(SELECT 1 FROM relacionadas r JOIN financeiro.pagamentos p ON p.reserva_id=r.id AND p.excluido_em IS NULL
      JOIN financeiro.rateios_pagamento rp ON rp.pagamento_id=p.id AND rp.excluido_em IS NULL
      JOIN financeiro.transacoes_pagamento t ON t.rateio_id=rp.id AND t.excluido_em IS NULL
      WHERE t.status IN ('CRIADA','PENDENTE'))
    OR EXISTS(SELECT 1 FROM relacionadas r JOIN financeiro.pagamentos p ON p.reserva_id=r.id AND p.excluido_em IS NULL
      JOIN financeiro.rateios_pagamento rp ON rp.pagamento_id=p.id AND rp.excluido_em IS NULL
      JOIN financeiro.transacoes_pagamento t ON t.rateio_id=rp.id AND t.excluido_em IS NULL
      JOIN financeiro.reembolsos re ON re.transacao_id=t.id AND re.excluido_em IS NULL
      WHERE re.status IN ('SOLICITADO','EM_PROCESSAMENTO'))
    OR EXISTS(SELECT 1 FROM relacionadas r JOIN financeiro.pagamentos p ON p.reserva_id=r.id AND p.excluido_em IS NULL
      WHERE r.status IN ('EXPIRADA','CANCELADA_PELO_ATLETA','CANCELADA_PELO_PROPRIETARIO')
      AND (CASE WHEN r.status='EXPIRADA' THEN
        (SELECT COALESCE(SUM(t.valor),0) FROM financeiro.rateios_pagamento rp
          JOIN financeiro.transacoes_pagamento t ON t.rateio_id=rp.id
          WHERE rp.pagamento_id=p.id AND rp.excluido_em IS NULL AND t.excluido_em IS NULL AND t.status IN ('APROVADA','ESTORNADA'))
        ELSE financeiro.juppi_limite_reembolso_reserva(r.id) END)
        > (SELECT COALESCE(SUM(re.valor),0) FROM financeiro.rateios_pagamento rp
          JOIN financeiro.transacoes_pagamento t ON t.rateio_id=rp.id JOIN financeiro.reembolsos re ON re.transacao_id=t.id
          WHERE rp.pagamento_id=p.id AND rp.excluido_em IS NULL AND t.excluido_em IS NULL AND re.excluido_em IS NULL AND re.status='CONCLUIDO'))
    INTO v_pendente;
  RETURN v_pendente;
END;
$$;
CREATE OR REPLACE FUNCTION catalogo.juppi_recurso_tem_pendencias(p_arena uuid,p_quadra uuid DEFAULT NULL)
RETURNS boolean LANGUAGE plpgsql AS $$
DECLARE v_pendente boolean;
BEGIN
  WITH relacionadas AS (
    SELECT r.* FROM reservas.reservas r JOIN catalogo.quadras q ON q.id=r.quadra_id
    WHERE r.excluido_em IS NULL AND q.arena_id=p_arena AND (p_quadra IS NULL OR r.quadra_id=p_quadra)
  )
  SELECT
    EXISTS(SELECT 1 FROM relacionadas r WHERE r.fim_em>clock_timestamp() AND
      (r.status IN ('SOLICITADA','CONFIRMADA') OR
       (r.status='PAGAMENTO_PENDENTE' AND r.expira_em>clock_timestamp())))
    OR EXISTS(SELECT 1 FROM relacionadas r JOIN financeiro.checkouts_reserva c ON c.reserva_id=r.id
      WHERE c.estado IN ('CRIANDO','CRIACAO_INDETERMINADA'))
    OR EXISTS(SELECT 1 FROM relacionadas r JOIN financeiro.checkouts_reserva c ON c.reserva_id=r.id
      JOIN financeiro.recebimentos_online p ON p.checkout_id=c.id
      WHERE p.situacao NOT IN ('PAGO','REEMBOLSADO')
        OR (p.situacao='PAGO' AND p.valor_reembolso>p.valor_devolvido))
    OR EXISTS(SELECT 1 FROM relacionadas r JOIN reservas.cancelamentos_arena t ON t.reserva_id=r.id WHERE t.decisao='AGUARDANDO')
    OR EXISTS(SELECT 1 FROM relacionadas r WHERE r.modalidade_reserva='PRESENCIAL'
      AND r.status IN ('CONFIRMADA','CONCLUIDA','AUSENCIA') AND r.preco_total_contratado>0
      AND NOT EXISTS(SELECT 1 FROM reservas.recebimentos_presenciais p WHERE p.reserva_id=r.id))
    OR EXISTS(SELECT 1 FROM relacionadas r JOIN financeiro.pagamentos p ON p.reserva_id=r.id AND p.excluido_em IS NULL
      JOIN financeiro.rateios_pagamento rp ON rp.pagamento_id=p.id AND rp.excluido_em IS NULL
      JOIN financeiro.transacoes_pagamento t ON t.rateio_id=rp.id AND t.excluido_em IS NULL
      WHERE t.status IN ('CRIADA','PENDENTE'))
    OR EXISTS(SELECT 1 FROM relacionadas r JOIN financeiro.pagamentos p ON p.reserva_id=r.id AND p.excluido_em IS NULL
      JOIN financeiro.rateios_pagamento rp ON rp.pagamento_id=p.id AND rp.excluido_em IS NULL
      JOIN financeiro.transacoes_pagamento t ON t.rateio_id=rp.id AND t.excluido_em IS NULL
      JOIN financeiro.reembolsos re ON re.transacao_id=t.id AND re.excluido_em IS NULL
      WHERE re.status IN ('SOLICITADO','EM_PROCESSAMENTO'))
    OR EXISTS(SELECT 1 FROM relacionadas r JOIN financeiro.pagamentos p ON p.reserva_id=r.id AND p.excluido_em IS NULL
      WHERE r.status IN ('EXPIRADA','CANCELADA_PELO_ATLETA','CANCELADA_PELO_PROPRIETARIO')
      AND (CASE WHEN r.status='EXPIRADA' THEN
        (SELECT COALESCE(SUM(t.valor),0) FROM financeiro.rateios_pagamento rp
          JOIN financeiro.transacoes_pagamento t ON t.rateio_id=rp.id
          WHERE rp.pagamento_id=p.id AND rp.excluido_em IS NULL AND t.excluido_em IS NULL AND t.status IN ('APROVADA','ESTORNADA'))
        ELSE financeiro.juppi_limite_reembolso_reserva(r.id) END)
        > (SELECT COALESCE(SUM(re.valor),0) FROM financeiro.rateios_pagamento rp
          JOIN financeiro.transacoes_pagamento t ON t.rateio_id=rp.id JOIN financeiro.reembolsos re ON re.transacao_id=t.id
          WHERE rp.pagamento_id=p.id AND rp.excluido_em IS NULL AND t.excluido_em IS NULL AND re.excluido_em IS NULL AND re.status='CONCLUIDO'))

    INTO v_pendente;
  RETURN v_pendente;
END; $$;
