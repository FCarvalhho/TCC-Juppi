package com.Juppi.serve.identidade.persistencia;

import com.Juppi.serve.identidade.dominio.PapelUsuario;
import com.Juppi.serve.identidade.dominio.RepositorioContas;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public class JdbcRepositorioContas implements RepositorioContas {
    private final JdbcTemplate banco;

    public JdbcRepositorioContas(JdbcTemplate banco) {
        this.banco = banco;
    }

    @Override
    public boolean bloquearContaAtiva(UUID usuario) {
        banco.queryForObject(
                "SELECT pg_advisory_xact_lock(hashtextextended(?,0))",
                Object.class,
                "juppi-perfil:" + usuario);
        return !banco.query(
                        "SELECT id FROM identidade.usuarios WHERE id=? AND ativo AND excluido_em IS"
                                + " NULL FOR UPDATE",
                        (registro, linha) -> registro.getObject(1, UUID.class),
                        usuario)
                .isEmpty();
    }

    @Override
    public List<PapelUsuario> consultarPapeis(UUID usuario) {
        return banco.query(
                "SELECT papel::text FROM identidade.usuarios_papeis WHERE usuario_id=? ORDER BY"
                        + " papel::text",
                (registro, linha) -> PapelUsuario.valueOf(registro.getString(1)),
                usuario);
    }

    @Override
    public void removerPapel(UUID usuario, PapelUsuario papel) {
        banco.update(
                "DELETE FROM identidade.usuarios_papeis WHERE usuario_id=? AND"
                        + " papel=?::identidade.papel_usuario",
                usuario,
                papel.name());
    }

    @Override
    public void desativarContaSemPapeis(UUID usuario) {
        banco.update(
                """
                UPDATE identidade.usuarios SET ativo=false,excluido_em=clock_timestamp()
                WHERE id=? AND NOT EXISTS(SELECT 1 FROM identidade.usuarios_papeis WHERE usuario_id=?)
                """,
                usuario,
                usuario);
    }
}
