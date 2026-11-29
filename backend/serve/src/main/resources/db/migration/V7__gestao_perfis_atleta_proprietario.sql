-- Gestão dos perfis, versão para concorrência e preservação do histórico.
-- As migrações V1 a V6 aplicadas permanecem intactas.
ALTER TABLE identidade.atletas ADD COLUMN versao bigint NOT NULL DEFAULT 0 CHECK (versao>=0);
ALTER TABLE identidade.proprietarios ADD COLUMN versao bigint NOT NULL DEFAULT 0 CHECK (versao>=0);

CREATE FUNCTION identidade.juppi_incrementar_versao_perfil() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  NEW.versao:=OLD.versao+1;
  RETURN NEW;
END;
$$;
CREATE TRIGGER atletas_versao BEFORE UPDATE ON identidade.atletas
FOR EACH ROW EXECUTE FUNCTION identidade.juppi_incrementar_versao_perfil();
CREATE TRIGGER proprietarios_versao BEFORE UPDATE ON identidade.proprietarios
FOR EACH ROW EXECUTE FUNCTION identidade.juppi_incrementar_versao_perfil();

CREATE TABLE identidade.eventos_perfil (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario_id uuid NOT NULL REFERENCES identidade.usuarios(id),
  perfil identidade.papel_usuario NOT NULL CHECK (perfil IN ('ATLETA','PROPRIETARIO')),
  acao varchar(20) NOT NULL CHECK (acao IN ('ATUALIZACAO','DESATIVACAO')),
  campos_alterados text[] NOT NULL CHECK (campos_alterados <@ ARRAY['nomeCompleto','razaoSocial','nomeFantasia','telefone','situacao']::text[]),
  ocorrido_em timestamptz NOT NULL DEFAULT clock_timestamp()
);
CREATE INDEX eventos_perfil_usuario_data ON identidade.eventos_perfil(usuario_id,ocorrido_em,id);
CREATE FUNCTION identidade.juppi_preservar_evento_perfil() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'Histórico do perfil não pode ser alterado ou apagado' USING ERRCODE='23514';
END;
$$;
CREATE TRIGGER eventos_perfil_preservar BEFORE UPDATE OR DELETE ON identidade.eventos_perfil
FOR EACH ROW EXECUTE FUNCTION identidade.juppi_preservar_evento_perfil();

CREATE FUNCTION identidade.juppi_perfil_tem_pendencias(p_usuario uuid,p_perfil identidade.papel_usuario)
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
END;
$$;

CREATE FUNCTION identidade.juppi_proteger_dados_perfil() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE v_perfil identidade.papel_usuario;
BEGIN
  IF TG_TABLE_NAME='atletas' THEN
    v_perfil:='ATLETA';
    IF (NEW.cpf,NEW.data_nascimento) IS DISTINCT FROM (OLD.cpf,OLD.data_nascimento) THEN
      RAISE EXCEPTION 'CPF e nascimento são fixos neste fluxo do MVP' USING ERRCODE='23514';
    END IF;
  ELSE
    v_perfil:='PROPRIETARIO';
    IF (NEW.tipo_documento,NEW.numero_documento) IS DISTINCT FROM (OLD.tipo_documento,OLD.numero_documento) THEN
      RAISE EXCEPTION 'Documento do proprietário é fixo neste fluxo do MVP' USING ERRCODE='23514';
    END IF;
    IF NEW.razao_social IS DISTINCT FROM OLD.razao_social THEN
      NEW.situacao_validacao:='PENDENTE';
      NEW.validado_por_usuario_id:=NULL;
      NEW.validado_em:=NULL;
      NEW.motivo_validacao:=NULL;
    END IF;
  END IF;
  IF OLD.excluido_em IS NOT NULL THEN
    RAISE EXCEPTION 'Perfil desativado não pode ser alterado ou reativado por este fluxo' USING ERRCODE='23514';
  END IF;
  IF NEW.excluido_em IS NOT NULL AND identidade.juppi_perfil_tem_pendencias(NEW.id,v_perfil) THEN
    RAISE EXCEPTION 'Resolva as pendências antes de desativar o perfil' USING ERRCODE='23514';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER a_atletas_proteger_dados BEFORE UPDATE ON identidade.atletas
FOR EACH ROW EXECUTE FUNCTION identidade.juppi_proteger_dados_perfil();
CREATE TRIGGER a_proprietarios_proteger_dados BEFORE UPDATE ON identidade.proprietarios
FOR EACH ROW EXECUTE FUNCTION identidade.juppi_proteger_dados_perfil();

-- Mudança da razão social também deve suspender publicação, inclusive em atualizações SQL diretas.
DROP TRIGGER proprietarios_suspender_arenas ON identidade.proprietarios;
CREATE TRIGGER proprietarios_suspender_arenas AFTER UPDATE OF situacao_validacao,razao_social ON identidade.proprietarios
FOR EACH ROW EXECUTE FUNCTION identidade.juppi_suspender_arenas_titular();

-- As inserções compartilham a trava de perfil; a desativação pela aplicação usa a trava exclusiva.
-- Assim, uma criação concorrente termina antes da conferência das pendências ou encontra o perfil desativado.
CREATE FUNCTION identidade.juppi_exigir_conta_ativa_perfil() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  PERFORM pg_advisory_xact_lock_shared(hashtextextended('juppi-perfil:'||NEW.id::text,0));
  IF NOT EXISTS(SELECT 1 FROM identidade.usuarios WHERE id=NEW.id AND ativo AND excluido_em IS NULL) THEN
    RAISE EXCEPTION 'Conta inativa não pode receber perfil' USING ERRCODE='23514';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER atletas_conta_ativa BEFORE INSERT ON identidade.atletas
FOR EACH ROW EXECUTE FUNCTION identidade.juppi_exigir_conta_ativa_perfil();
CREATE TRIGGER proprietarios_conta_ativa BEFORE INSERT ON identidade.proprietarios
FOR EACH ROW EXECUTE FUNCTION identidade.juppi_exigir_conta_ativa_perfil();

CREATE FUNCTION catalogo.juppi_exigir_titular_ativo() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  PERFORM pg_advisory_xact_lock_shared(hashtextextended('juppi-perfil:'||NEW.proprietario_id::text,0));
  IF NOT EXISTS(SELECT 1 FROM identidade.proprietarios p JOIN identidade.usuarios u ON u.id=p.id
    WHERE p.id=NEW.proprietario_id AND p.excluido_em IS NULL AND u.ativo AND u.excluido_em IS NULL) THEN
    RAISE EXCEPTION 'Titular inativo não pode cadastrar arena' USING ERRCODE='23514';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER a_arenas_titular_ativo BEFORE INSERT ON catalogo.arenas
FOR EACH ROW EXECUTE FUNCTION catalogo.juppi_exigir_titular_ativo();

CREATE FUNCTION reservas.juppi_exigir_perfis_ativos() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE v_titular uuid; v_id uuid;
BEGIN
  SELECT a.proprietario_id INTO v_titular FROM catalogo.quadras q JOIN catalogo.arenas a ON a.id=q.arena_id WHERE q.id=NEW.quadra_id;
  FOR v_id IN SELECT DISTINCT x FROM unnest(ARRAY[v_titular,NEW.atleta_id]) x WHERE x IS NOT NULL ORDER BY x LOOP
    PERFORM pg_advisory_xact_lock_shared(hashtextextended('juppi-perfil:'||v_id::text,0));
  END LOOP;
  IF NOT EXISTS(SELECT 1 FROM identidade.proprietarios p JOIN identidade.usuarios u ON u.id=p.id
    WHERE p.id=v_titular AND p.excluido_em IS NULL AND u.ativo AND u.excluido_em IS NULL) THEN
    RAISE EXCEPTION 'Titular inativo não pode receber nova reserva' USING ERRCODE='23514';
  END IF;
  IF NEW.atleta_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM identidade.atletas a JOIN identidade.usuarios u ON u.id=a.id
    WHERE a.id=NEW.atleta_id AND a.excluido_em IS NULL AND u.ativo AND u.excluido_em IS NULL) THEN
    RAISE EXCEPTION 'Perfil de atleta inativo não pode reservar' USING ERRCODE='23514';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER a0_reservas_perfis_ativos BEFORE INSERT ON reservas.reservas
FOR EACH ROW EXECUTE FUNCTION reservas.juppi_exigir_perfis_ativos();

COMMENT ON TABLE identidade.eventos_perfil IS 'Auditoria de edição e desativação do próprio perfil; registra nomes de campos, sem copiar documentos, contatos ou credenciais.';
