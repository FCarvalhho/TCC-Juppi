-- Sprint 2: unidade de cobrança e iluminação. Histórico V1–V9 preservado.
ALTER TABLE catalogo.quadras ADD COLUMN iluminada boolean NOT NULL DEFAULT false;
ALTER TABLE catalogo.quadras ADD COLUMN unidade_cobranca varchar(12) NOT NULL DEFAULT 'POR_HORA';
ALTER TABLE catalogo.quadras ADD COLUMN preco_sessao numeric(10,2);
ALTER TABLE catalogo.quadras ADD COLUMN duracao_sessao_minutos integer;
ALTER TABLE catalogo.quadras ALTER COLUMN preco_base_hora DROP NOT NULL;
ALTER TABLE catalogo.quadras ADD CONSTRAINT cobranca_espaco_valida CHECK (
 (unidade_cobranca='POR_HORA' AND preco_base_hora>0 AND preco_base_hora IS NOT NULL AND preco_sessao IS NULL AND duracao_sessao_minutos IS NULL)
 OR (unidade_cobranca='POR_SESSAO' AND preco_base_hora IS NULL AND preco_sessao>0 AND preco_sessao IS NOT NULL AND duracao_sessao_minutos>0 AND duracao_sessao_minutos IS NOT NULL)
);
ALTER TABLE catalogo.eventos_catalogo DROP CONSTRAINT eventos_catalogo_campos_alterados_check;
ALTER TABLE catalogo.eventos_catalogo ADD CONSTRAINT eventos_catalogo_campos_alterados_check CHECK (
 cardinality(campos_alterados)>0 AND campos_alterados <@ ARRAY[
 'cadastro','nome','descricao','endereco','bairro','cidade','estado','latitude','longitude','fusoHorario','telefoneContato',
 'tipoPiso','coberta','precoHora','modalidades','situacao','horarios','iluminada','cobranca']::text[]
);

CREATE FUNCTION catalogo.juppi_buscar_espacos_disponiveis(
 p_latitude numeric,p_longitude numeric,p_inicio timestamptz,p_fim timestamptz,
 p_esporte_id int DEFAULT NULL,p_raio_km numeric DEFAULT 20,p_preco_min numeric DEFAULT NULL,
 p_preco_max numeric DEFAULT NULL,p_bairro varchar DEFAULT NULL,p_unidade varchar DEFAULT NULL
) RETURNS TABLE(quadra_id uuid,arena_id uuid,nome_arena varchar(100),nome_quadra varchar(50),distancia_km numeric,preco_unitario numeric)
LANGUAGE sql STABLE AS $$
 SELECT q.id,a.id,a.nome,q.nome,catalogo.juppi_distancia_km(p_latitude,p_longitude,a.latitude,a.longitude),COALESCE(q.preco_base_hora,q.preco_sessao)
 FROM catalogo.quadras q JOIN catalogo.arenas a ON a.id=q.arena_id
 JOIN identidade.proprietarios titular ON titular.id=a.proprietario_id JOIN identidade.usuarios u ON u.id=titular.id
 LEFT JOIN catalogo.configuracoes_reserva c ON c.arena_id=a.id
 WHERE q.ativa AND q.excluido_em IS NULL AND a.ativa AND a.excluido_em IS NULL AND a.situacao_publicacao='PUBLICADA'
 AND titular.excluido_em IS NULL AND titular.situacao_validacao='APROVADA' AND u.ativo AND u.excluido_em IS NULL
 AND p_inicio<p_fim AND p_inicio>=now()+make_interval(mins=>COALESCE(c.antecedencia_minutos,30))
 AND (p_inicio AT TIME ZONE a.fuso_horario)::date BETWEEN (now() AT TIME ZONE a.fuso_horario)::date AND (now() AT TIME ZONE a.fuso_horario)::date+90
 AND (p_inicio AT TIME ZONE a.fuso_horario)::date=(p_fim AT TIME ZONE a.fuso_horario)::date
 AND ((q.unidade_cobranca='POR_HORA' AND mod(extract(epoch FROM p_fim-p_inicio),3600)=0)
   OR (q.unidade_cobranca='POR_SESSAO' AND extract(epoch FROM p_fim-p_inicio)=q.duracao_sessao_minutos*60::bigint))
 AND (p_unidade IS NULL OR p_unidade=q.unidade_cobranca)
 AND (p_bairro IS NULL OR lower(a.bairro)=lower(p_bairro))
 AND (p_preco_min IS NULL OR COALESCE(q.preco_base_hora,q.preco_sessao)>=p_preco_min)
 AND (p_preco_max IS NULL OR COALESCE(q.preco_base_hora,q.preco_sessao)<=p_preco_max)
 AND EXISTS(SELECT 1 FROM catalogo.esportes_quadra eq WHERE eq.quadra_id=q.id AND eq.ativa AND (p_esporte_id IS NULL OR eq.esporte_id=p_esporte_id))
 AND EXISTS(SELECT 1 FROM catalogo.horarios_quadra h WHERE h.quadra_id=q.id AND h.excluido_em IS NULL
   AND h.dia_da_semana=extract(dow FROM p_inicio AT TIME ZONE a.fuso_horario)::int
   AND (p_inicio AT TIME ZONE a.fuso_horario)::time>=h.hora_inicio AND (p_fim AT TIME ZONE a.fuso_horario)::time<=h.hora_fim)
 AND NOT EXISTS(SELECT 1 FROM reservas.ocupacoes_quadra oc JOIN reservas.reservas r ON r.id=oc.reserva_id
   WHERE oc.quadra_id=q.id AND NOT(r.status='PAGAMENTO_PENDENTE' AND r.expira_em<=now())
   AND tstzrange(oc.inicio_em,oc.fim_em,'[)') && tstzrange(p_inicio,p_fim,'[)'))
 AND catalogo.juppi_distancia_km(p_latitude,p_longitude,a.latitude,a.longitude)<=p_raio_km
 ORDER BY 5,q.unidade_cobranca,6;
$$;
