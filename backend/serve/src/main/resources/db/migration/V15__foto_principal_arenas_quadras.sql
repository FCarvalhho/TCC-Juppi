-- Foto principal opcional do catálogo. Preserva todos os cadastros e históricos.
-- As imagens usam o PostgreSQL do MVP; não há dependência de armazenamento externo.
ALTER TABLE catalogo.arenas
  ADD COLUMN foto_conteudo bytea,
  ADD COLUMN foto_tipo varchar(20),
  ADD COLUMN foto_versao bigint NOT NULL DEFAULT 0 CHECK (foto_versao >= 0),
  ADD CONSTRAINT foto_principal_arena_valida CHECK (
    (foto_conteudo IS NULL AND foto_tipo IS NULL)
    OR (foto_conteudo IS NOT NULL AND foto_tipo IS NOT NULL AND foto_tipo IN ('image/jpeg','image/png')
      AND octet_length(foto_conteudo) BETWEEN 1 AND 2097152)
  );

ALTER TABLE catalogo.quadras
  ADD COLUMN foto_conteudo bytea,
  ADD COLUMN foto_tipo varchar(20),
  ADD COLUMN foto_versao bigint NOT NULL DEFAULT 0 CHECK (foto_versao >= 0),
  ADD CONSTRAINT foto_principal_quadra_valida CHECK (
    (foto_conteudo IS NULL AND foto_tipo IS NULL)
    OR (foto_conteudo IS NOT NULL AND foto_tipo IS NOT NULL AND foto_tipo IN ('image/jpeg','image/png')
      AND octet_length(foto_conteudo) BETWEEN 1 AND 2097152)
  );

CREATE FUNCTION catalogo.juppi_versionar_foto_principal()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP='INSERT' THEN
    NEW.foto_versao := CASE WHEN NEW.foto_conteudo IS NULL THEN 0 ELSE 1 END;
  ELSIF (NEW.foto_conteudo,NEW.foto_tipo) IS DISTINCT FROM (OLD.foto_conteudo,OLD.foto_tipo) THEN
    NEW.foto_versao := OLD.foto_versao + 1;
  ELSE
    NEW.foto_versao := OLD.foto_versao;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER arenas_versionar_foto_principal
BEFORE INSERT OR UPDATE OF foto_conteudo,foto_tipo,foto_versao ON catalogo.arenas
FOR EACH ROW EXECUTE FUNCTION catalogo.juppi_versionar_foto_principal();
CREATE TRIGGER quadras_versionar_foto_principal
BEFORE INSERT OR UPDATE OF foto_conteudo,foto_tipo,foto_versao ON catalogo.quadras
FOR EACH ROW EXECUTE FUNCTION catalogo.juppi_versionar_foto_principal();

ALTER TABLE catalogo.eventos_catalogo DROP CONSTRAINT eventos_catalogo_campos_alterados_check;
ALTER TABLE catalogo.eventos_catalogo ADD CONSTRAINT eventos_catalogo_campos_alterados_check CHECK (
  cardinality(campos_alterados)>0 AND campos_alterados <@ ARRAY[
    'cadastro','nome','descricao','endereco','bairro','cidade','estado','latitude','longitude','fusoHorario','telefoneContato',
    'tipoPiso','coberta','precoHora','modalidades','situacao','horarios','iluminada','cobranca','fotoPrincipal']::text[]
);
