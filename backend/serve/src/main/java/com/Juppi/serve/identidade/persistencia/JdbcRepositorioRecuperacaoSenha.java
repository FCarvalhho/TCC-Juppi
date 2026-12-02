package com.Juppi.serve.identidade.persistencia;

import com.Juppi.serve.identidade.dominio.RepositorioRecuperacaoSenha;
import com.Juppi.serve.identidade.dominio.TokenRecuperacao;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

@Repository
public class JdbcRepositorioRecuperacaoSenha implements RepositorioRecuperacaoSenha {
    private final JdbcTemplate banco;

    public JdbcRepositorioRecuperacaoSenha(JdbcTemplate banco) {
        this.banco = banco;
    }

    @Override
    public void substituirToken(UUID usuario, String hash, Instant criado, Instant expira) {
        banco.update(
                "UPDATE identidade.tokens_recuperacao_senha SET revogado_em=? WHERE usuario_id=? AND utilizado_em IS NULL AND revogado_em IS NULL",
                Timestamp.from(criado),
                usuario);
        banco.update(
                "INSERT INTO identidade.tokens_recuperacao_senha(usuario_id,token_hash,criado_em,expira_em) VALUES(?,?,?,?)",
                usuario,
                hash,
                Timestamp.from(criado),
                Timestamp.from(expira));
        banco.update(
                "INSERT INTO identidade.eventos_autenticacao(usuario_id,tipo) VALUES(?,'RECUPERACAO_SOLICITADA')",
                usuario);
    }

    @Override
    public Optional<TokenRecuperacao> localizar(String hash) {
        return banco
                .query(
                        "SELECT usuario_id,token_hash,expira_em FROM identidade.tokens_recuperacao_senha WHERE token_hash=? AND utilizado_em IS NULL AND revogado_em IS NULL",
                        (r, n) ->
                                new TokenRecuperacao(
                                        r.getObject(1, UUID.class),
                                        r.getString(2),
                                        r.getTimestamp(3).toInstant()),
                        hash)
                .stream()
                .findFirst();
    }

    @Override
    public boolean consumir(String hash, Instant agora) {
        return banco.update(
                        "UPDATE identidade.tokens_recuperacao_senha SET utilizado_em=? WHERE token_hash=? AND utilizado_em IS NULL AND revogado_em IS NULL AND expira_em>?",
                        Timestamp.from(agora),
                        hash,
                        Timestamp.from(agora))
                == 1;
    }

    @Override
    public void redefinirSenha(UUID usuario, String hashSenha, Instant agora) {
        banco.update(
                "UPDATE identidade.credenciais_usuarios SET hash_senha=?,senha_alterada_em=?,falhas_consecutivas=0,bloqueado_ate=NULL,troca_senha_obrigatoria=false WHERE usuario_id=?",
                hashSenha,
                Timestamp.from(agora),
                usuario);
        banco.update(
                "UPDATE identidade.sessoes_usuarios SET revogada_em=?,motivo_revogacao='SENHA_REDEFINIDA' WHERE usuario_id=? AND revogada_em IS NULL",
                Timestamp.from(agora),
                usuario);
        banco.update(
                "UPDATE identidade.tokens_recuperacao_senha SET revogado_em=? WHERE usuario_id=? AND utilizado_em IS NULL AND revogado_em IS NULL",
                Timestamp.from(agora),
                usuario);
        banco.update(
                "INSERT INTO identidade.eventos_autenticacao(usuario_id,tipo) VALUES(?,'SENHA_REDEFINIDA')",
                usuario);
    }

    @Override
    public void registrarFalhaEnvio(UUID usuario, String hash) {
        banco.update(
                "UPDATE identidade.tokens_recuperacao_senha SET revogado_em=clock_timestamp() WHERE usuario_id=? AND token_hash=? AND utilizado_em IS NULL AND revogado_em IS NULL",
                usuario,
                hash);
        banco.update(
                "INSERT INTO identidade.falhas_envio_recuperacao(usuario_id) VALUES(?)", usuario);
    }
}
