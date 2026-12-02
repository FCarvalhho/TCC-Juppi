-- Sprint 1: recuperação e foto/interesses. V1–V8 preservadas.
CREATE TABLE identidade.falhas_envio_recuperacao (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario_id uuid NOT NULL REFERENCES identidade.usuarios(id),
  ocorrido_em timestamptz NOT NULL DEFAULT clock_timestamp()
);
ALTER TABLE identidade.atletas ADD COLUMN foto_conteudo bytea;
ALTER TABLE identidade.atletas ADD COLUMN foto_tipo varchar(20);
ALTER TABLE identidade.atletas ADD CONSTRAINT foto_atleta_valida CHECK (
  (foto_conteudo IS NULL AND foto_tipo IS NULL) OR
  (foto_conteudo IS NOT NULL AND foto_tipo IN ('image/jpeg','image/png') AND octet_length(foto_conteudo) BETWEEN 1 AND 2097152)
);
ALTER TABLE identidade.eventos_perfil DROP CONSTRAINT eventos_perfil_campos_alterados_check;
ALTER TABLE identidade.eventos_perfil ADD CONSTRAINT eventos_perfil_campos_alterados_check CHECK (
 campos_alterados <@ ARRAY['nomeCompleto','razaoSocial','nomeFantasia','telefone','situacao','fotoUrl','esporteIds']::text[]
);
