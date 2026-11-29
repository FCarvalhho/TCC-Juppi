package com.Juppi.serve.identidade.persistencia;

import com.Juppi.serve.identidade.dominio.RepositorioSessoes;
import com.Juppi.serve.identidade.dominio.UsuarioAtivo;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

@Repository
public class JdbcRepositorioSessoes implements RepositorioSessoes {
    private final JdbcTemplate jdbc;

    public JdbcRepositorioSessoes(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public void criar(UUID id, String hash, Instant expira) {
        jdbc.update(
                "INSERT INTO identidade.sessoes_usuarios(usuario_id,token_hash,expira_em)"
                        + " VALUES(?,?,?)",
                id,
                hash,
                Timestamp.from(expira));
    }

    @Override
    public Optional<UsuarioAtivo> localizar(String hash) {
        return jdbc
                .query(
                        """
                        SELECT u.id,u.email,ARRAY(SELECT p.papel::text FROM identidade.usuarios_papeis p WHERE p.usuario_id=u.id ORDER BY p.papel::text) AS papeis
                        FROM identidade.sessoes_usuarios s JOIN identidade.usuarios u ON u.id=s.usuario_id
                        WHERE s.token_hash=? AND s.revogada_em IS NULL AND s.expira_em>now() AND u.ativo AND u.excluido_em IS NULL
                        """,
                        (rs, n) ->
                                new UsuarioAtivo(
                                        rs.getObject("id", UUID.class),
                                        rs.getString("email"),
                                        JdbcRepositorioIdentidade.mapearPapeis(rs)),
                        hash)
                .stream()
                .findFirst();
    }

    @Override
    public boolean revogar(UUID id, String hash) {
        return jdbc.update(
                        "UPDATE identidade.sessoes_usuarios SET"
                                + " revogada_em=now(),motivo_revogacao='LOGOUT' WHERE usuario_id=? AND"
                                + " token_hash=? AND revogada_em IS NULL",
                        id,
                        hash)
                > 0;
    }
}
