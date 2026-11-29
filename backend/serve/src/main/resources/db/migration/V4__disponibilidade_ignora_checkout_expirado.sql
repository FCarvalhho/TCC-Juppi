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
