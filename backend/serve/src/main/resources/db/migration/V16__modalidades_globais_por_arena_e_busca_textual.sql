-- Mantém os IDs existentes e separa disponibilidade global de disponibilidade por arena.
CREATE FUNCTION catalogo.juppi_normalizar_busca(texto text)
RETURNS text LANGUAGE sql IMMUTABLE STRICT PARALLEL SAFE AS $$
  SELECT lower(translate(
    normalize(regexp_replace(btrim(texto),'\s+',' ','g'),NFC),
    'ÁÀÂÃÄÉÈÊËÍÌÎÏÓÒÔÕÖÚÙÛÜÇÑáàâãäéèêëíìîïóòôõöúùûüçñ',
    'aaaaaeeeeiiiiooooouuuucnaaaaaeeeeiiiiooooouuuucn'));
$$;

-- Não une nem exclui silenciosamente modalidades de bancos já utilizados.
DO $$
BEGIN
  IF EXISTS(SELECT 1 FROM catalogo.esportes GROUP BY catalogo.juppi_normalizar_busca(nome) HAVING count(*)>1) THEN
    RAISE EXCEPTION 'Modalidades com nomes equivalentes exigem revisão antes da atualização; nenhum ID foi alterado.';
  END IF;
END;
$$;

ALTER TABLE catalogo.esportes
  ADD COLUMN global boolean NOT NULL DEFAULT true,
  ADD COLUMN criado_por_usuario_id uuid REFERENCES identidade.usuarios(id),
  ADD CONSTRAINT esporte_nome_preenchido CHECK (length(btrim(nome))>0);
CREATE UNIQUE INDEX esportes_nome_normalizado_unico ON catalogo.esportes(catalogo.juppi_normalizar_busca(nome));

CREATE TABLE catalogo.esportes_arenas (
  arena_id uuid NOT NULL REFERENCES catalogo.arenas(id),
  esporte_id integer NOT NULL REFERENCES catalogo.esportes(id),
  descricao varchar(150),
  criado_por_usuario_id uuid NOT NULL REFERENCES identidade.usuarios(id),
  criado_em timestamptz NOT NULL DEFAULT clock_timestamp(),
  PRIMARY KEY(arena_id,esporte_id)
);
CREATE INDEX esportes_arenas_por_modalidade ON catalogo.esportes_arenas(esporte_id,arena_id);

CREATE TABLE catalogo.eventos_modalidade (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  esporte_id integer NOT NULL REFERENCES catalogo.esportes(id),
  arena_id uuid REFERENCES catalogo.arenas(id),
  usuario_id uuid NOT NULL REFERENCES identidade.usuarios(id),
  acao varchar(20) NOT NULL CHECK (acao IN ('CADASTRO_GLOBAL','PROMOCAO_GLOBAL','VINCULO_ARENA')),
  ocorrido_em timestamptz NOT NULL DEFAULT clock_timestamp(),
  CHECK ((acao='VINCULO_ARENA')=(arena_id IS NOT NULL))
);
CREATE INDEX eventos_modalidade_historico ON catalogo.eventos_modalidade(esporte_id,ocorrido_em,id);
CREATE TRIGGER eventos_modalidade_preservar BEFORE UPDATE OR DELETE ON catalogo.eventos_modalidade
FOR EACH ROW EXECUTE FUNCTION reservas.juppi_preservar_evento_historico();

CREATE FUNCTION catalogo.juppi_validar_vinculo_modalidade_arena()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP<>'INSERT' THEN
    RAISE EXCEPTION 'O vínculo de modalidade é histórico e não pode ser alterado ou apagado.' USING ERRCODE='23514';
  END IF;
  PERFORM catalogo.juppi_bloquear_arena(NEW.arena_id,true);
  IF NOT EXISTS(SELECT 1 FROM catalogo.arenas a
      JOIN identidade.proprietarios p ON p.id=a.proprietario_id
      JOIN identidade.usuarios u ON u.id=p.id
      WHERE a.id=NEW.arena_id AND a.proprietario_id=NEW.criado_por_usuario_id
      AND a.excluido_em IS NULL AND p.excluido_em IS NULL AND u.ativo AND u.excluido_em IS NULL) THEN
    RAISE EXCEPTION 'Somente o proprietário ativo pode disponibilizar a modalidade nesta arena.' USING ERRCODE='23514';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER esportes_arenas_validar BEFORE INSERT OR UPDATE OR DELETE ON catalogo.esportes_arenas
FOR EACH ROW EXECUTE FUNCTION catalogo.juppi_validar_vinculo_modalidade_arena();

CREATE FUNCTION catalogo.juppi_validar_escopo_modalidade_quadra()
RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE arena uuid;
BEGIN
  IF NOT NEW.ativa THEN RETURN NEW; END IF;
  SELECT arena_id INTO arena FROM catalogo.quadras WHERE id=NEW.quadra_id;
  PERFORM catalogo.juppi_bloquear_arena(arena,true);
  IF NOT EXISTS(SELECT 1 FROM catalogo.esportes e WHERE e.id=NEW.esporte_id
      AND (e.global OR EXISTS(SELECT 1 FROM catalogo.esportes_arenas ea WHERE ea.esporte_id=e.id AND ea.arena_id=arena))) THEN
    RAISE EXCEPTION 'Modalidade não disponível para a arena desta quadra.' USING ERRCODE='23514';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER a0_modalidades_quadra_escopo BEFORE INSERT OR UPDATE OF quadra_id,esporte_id,ativa ON catalogo.esportes_quadra
FOR EACH ROW EXECUTE FUNCTION catalogo.juppi_validar_escopo_modalidade_quadra();

CREATE FUNCTION catalogo.juppi_preservar_identidade_modalidade()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF (NEW.id,NEW.nome,NEW.criado_por_usuario_id,NEW.criado_em) IS DISTINCT FROM
     (OLD.id,OLD.nome,OLD.criado_por_usuario_id,OLD.criado_em) OR (OLD.global AND NOT NEW.global) THEN
    RAISE EXCEPTION 'Identidade da modalidade e disponibilidade global não podem ser revertidas.' USING ERRCODE='23514';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER esportes_preservar_identidade BEFORE UPDATE ON catalogo.esportes
FOR EACH ROW EXECUTE FUNCTION catalogo.juppi_preservar_identidade_modalidade();
