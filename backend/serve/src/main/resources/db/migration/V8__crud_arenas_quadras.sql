-- CRUDs do catálogo. Migrações V1–V7 permanecem intactas.
ALTER TABLE catalogo.esportes_quadra ADD COLUMN ativa boolean NOT NULL DEFAULT true;

CREATE TABLE catalogo.eventos_catalogo (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario_id uuid NOT NULL REFERENCES identidade.usuarios(id),
  tipo_recurso varchar(10) NOT NULL CHECK (tipo_recurso IN ('ARENA','QUADRA')),
  recurso_id uuid NOT NULL,
  acao varchar(20) NOT NULL CHECK (acao IN ('CRIACAO','ATUALIZACAO','PAUSA','REATIVACAO','EXCLUSAO')),
  campos_alterados text[] NOT NULL CHECK (cardinality(campos_alterados)>0 AND campos_alterados <@ ARRAY[
    'cadastro','nome','descricao','endereco','bairro','cidade','estado','latitude','longitude','fusoHorario','telefoneContato',
    'tipoPiso','coberta','precoHora','modalidades','situacao','horarios']::text[]),
  ocorrido_em timestamptz NOT NULL DEFAULT clock_timestamp()
);
CREATE INDEX eventos_catalogo_recurso ON catalogo.eventos_catalogo(tipo_recurso,recurso_id,ocorrido_em,id);
CREATE TRIGGER eventos_catalogo_preservar BEFORE UPDATE OR DELETE ON catalogo.eventos_catalogo
FOR EACH ROW EXECUTE FUNCTION reservas.juppi_preservar_evento_historico();

-- Ordem comum: perfil do titular, catálogo da arena, registros da arena/quadra.
-- Reservas usam trava compartilhada; mutações do catálogo usam exclusiva.
CREATE FUNCTION catalogo.juppi_bloquear_arena(p_arena uuid,p_exclusivo boolean)
RETURNS void LANGUAGE plpgsql AS $$
DECLARE v_titular uuid;
BEGIN
  SELECT proprietario_id INTO v_titular FROM catalogo.arenas WHERE id=p_arena;
  IF v_titular IS NULL THEN RAISE EXCEPTION 'Arena inexistente' USING ERRCODE='23514'; END IF;
  PERFORM pg_advisory_xact_lock_shared(hashtextextended('juppi-perfil:'||v_titular::text,0));
  IF p_exclusivo THEN
    PERFORM pg_advisory_xact_lock(hashtextextended('juppi-catalogo:'||p_arena::text,0));
  ELSE
    PERFORM pg_advisory_xact_lock_shared(hashtextextended('juppi-catalogo:'||p_arena::text,0));
  END IF;
END; $$;

CREATE FUNCTION catalogo.juppi_recurso_tem_pendencias(p_arena uuid,p_quadra uuid DEFAULT NULL)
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
        OR (p.situacao='PAGO' AND r.status IN ('EXPIRADA','CANCELADA_PELO_ATLETA','CANCELADA_PELO_PROPRIETARIO')))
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

CREATE FUNCTION catalogo.juppi_recurso_tem_compromissos(p_arena uuid,p_quadra uuid DEFAULT NULL,p_esporte int DEFAULT NULL)
RETURNS boolean LANGUAGE sql VOLATILE AS $$
  SELECT EXISTS(SELECT 1 FROM reservas.reservas r JOIN catalogo.quadras q ON q.id=r.quadra_id
    WHERE q.arena_id=p_arena AND (p_quadra IS NULL OR r.quadra_id=p_quadra)
      AND (p_esporte IS NULL OR r.esporte_id=p_esporte) AND r.excluido_em IS NULL
      AND ((r.fim_em>clock_timestamp() AND (r.status IN ('SOLICITADA','CONFIRMADA')
        OR (r.status='PAGAMENTO_PENDENTE' AND r.expira_em>clock_timestamp())))
        OR EXISTS(SELECT 1 FROM financeiro.checkouts_reserva c WHERE c.reserva_id=r.id
          AND c.estado IN ('CRIANDO','CRIACAO_INDETERMINADA'))));
$$;

CREATE FUNCTION catalogo.juppi_proteger_ciclo_catalogo() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE v_arena uuid; v_quadra uuid;
BEGIN
  IF TG_TABLE_NAME='arenas' THEN v_arena:=NEW.id; ELSE v_arena:=NEW.arena_id; v_quadra:=NEW.id; END IF;
  PERFORM catalogo.juppi_bloquear_arena(v_arena,true);
  IF OLD.excluido_em IS NOT NULL THEN RAISE EXCEPTION 'Recurso excluído não pode ser alterado' USING ERRCODE='23514'; END IF;
  IF TG_TABLE_NAME='arenas' THEN
    IF OLD.proprietario_id IS DISTINCT FROM NEW.proprietario_id THEN
      RAISE EXCEPTION 'Transferência de titularidade não permitida nesta operação' USING ERRCODE='23514';
    END IF;
    IF OLD.fuso_horario IS DISTINCT FROM NEW.fuso_horario
      AND catalogo.juppi_recurso_tem_compromissos(v_arena) THEN
      RAISE EXCEPTION 'Fuso protegido por compromissos existentes' USING ERRCODE='23514';
    END IF;
  ELSE
    IF OLD.arena_id IS DISTINCT FROM NEW.arena_id THEN
      RAISE EXCEPTION 'Transferência de quadra não permitida nesta operação' USING ERRCODE='23514';
    END IF;
  END IF;
  IF ((OLD.ativa AND NOT NEW.ativa) OR NEW.excluido_em IS NOT NULL)
    AND catalogo.juppi_recurso_tem_pendencias(v_arena,v_quadra) THEN
    RAISE EXCEPTION 'Resolva os compromissos e pendências antes de pausar ou excluir' USING ERRCODE='23514';
  END IF;
  IF NEW.ativa AND (NOT OLD.ativa) THEN
    IF NOT EXISTS(SELECT 1 FROM catalogo.arenas a JOIN identidade.proprietarios p ON p.id=a.proprietario_id
      JOIN identidade.usuarios u ON u.id=p.id WHERE a.id=v_arena AND p.excluido_em IS NULL
      AND u.ativo AND u.excluido_em IS NULL AND (TG_TABLE_NAME='arenas' OR a.excluido_em IS NULL)) THEN
      RAISE EXCEPTION 'Titular ou arena indisponível para reativação' USING ERRCODE='23514';
    END IF;
  END IF;
  RETURN NEW;
END; $$;
CREATE TRIGGER a_arenas_ciclo_catalogo BEFORE UPDATE ON catalogo.arenas
FOR EACH ROW EXECUTE FUNCTION catalogo.juppi_proteger_ciclo_catalogo();
CREATE TRIGGER a_quadras_ciclo_catalogo BEFORE UPDATE ON catalogo.quadras
FOR EACH ROW EXECUTE FUNCTION catalogo.juppi_proteger_ciclo_catalogo();

CREATE FUNCTION catalogo.juppi_proteger_inclusao_quadra() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  PERFORM catalogo.juppi_bloquear_arena(NEW.arena_id,true);
  IF NOT EXISTS(SELECT 1 FROM catalogo.arenas a JOIN identidade.proprietarios p ON p.id=a.proprietario_id
    JOIN identidade.usuarios u ON u.id=p.id WHERE a.id=NEW.arena_id AND a.excluido_em IS NULL
    AND p.excluido_em IS NULL AND u.ativo AND u.excluido_em IS NULL) THEN
    RAISE EXCEPTION 'Arena ou titular indisponível' USING ERRCODE='23514';
  END IF;
  RETURN NEW;
END; $$;
CREATE TRIGGER a_quadras_inclusao BEFORE INSERT ON catalogo.quadras
FOR EACH ROW EXECUTE FUNCTION catalogo.juppi_proteger_inclusao_quadra();

CREATE FUNCTION catalogo.juppi_proteger_modalidade_quadra() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE v_arena uuid;
BEGIN
  IF NEW.quadra_id IS DISTINCT FROM OLD.quadra_id OR NEW.esporte_id IS DISTINCT FROM OLD.esporte_id THEN
    RAISE EXCEPTION 'Vínculo histórico de modalidade é imutável' USING ERRCODE='23514';
  END IF;
  SELECT arena_id INTO v_arena FROM catalogo.quadras WHERE id=NEW.quadra_id;
  PERFORM catalogo.juppi_bloquear_arena(v_arena,true);
  IF OLD.ativa AND NOT NEW.ativa AND catalogo.juppi_recurso_tem_compromissos(v_arena,NEW.quadra_id,NEW.esporte_id) THEN
    RAISE EXCEPTION 'Modalidade protegida por compromissos existentes' USING ERRCODE='23514';
  END IF;
  RETURN NEW;
END; $$;
CREATE TRIGGER a_modalidades_quadra_proteger BEFORE UPDATE ON catalogo.esportes_quadra
FOR EACH ROW EXECUTE FUNCTION catalogo.juppi_proteger_modalidade_quadra();

CREATE FUNCTION reservas.juppi_exigir_catalogo_disponivel() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE v_arena uuid;
BEGIN
  SELECT arena_id INTO v_arena FROM catalogo.quadras WHERE id=NEW.quadra_id;
  PERFORM catalogo.juppi_bloquear_arena(v_arena,false);
  IF NOT EXISTS(SELECT 1 FROM catalogo.quadras q JOIN catalogo.arenas a ON a.id=q.arena_id
    JOIN catalogo.esportes_quadra eq ON eq.quadra_id=q.id
    WHERE q.id=NEW.quadra_id AND eq.esporte_id=NEW.esporte_id AND eq.ativa AND q.ativa
      AND q.excluido_em IS NULL AND a.ativa AND a.excluido_em IS NULL AND a.situacao_publicacao='PUBLICADA') THEN
    RAISE EXCEPTION 'Arena, quadra ou modalidade indisponível' USING ERRCODE='23514';
  END IF;
  RETURN NEW;
END; $$;
CREATE TRIGGER a1_reservas_catalogo_disponivel BEFORE INSERT ON reservas.reservas
FOR EACH ROW EXECUTE FUNCTION reservas.juppi_exigir_catalogo_disponivel();

-- Uma pendência ONLINE vencida não deve ocultar horários na busca enquanto aguarda o agendador.
CREATE OR REPLACE FUNCTION catalogo.juppi_buscar_quadras_disponiveis(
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
      WHERE eq.quadra_id = q.id AND eq.ativa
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
      JOIN reservas.reservas r ON r.id=oc.reserva_id
      WHERE NOT(r.status='PAGAMENTO_PENDENTE' AND r.expira_em<=now())
        AND oc.quadra_id = q.id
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

