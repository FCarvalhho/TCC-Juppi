package com.Juppi.serve.identidade.persistencia;

import com.Juppi.serve.identidade.dominio.RevogarSessoesDoUsuario;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.util.UUID;

@Repository
public class JdbcRevogacaoSessoes implements RevogarSessoesDoUsuario {
    private final JdbcTemplate banco;

    public JdbcRevogacaoSessoes(JdbcTemplate banco) {
        this.banco = banco;
    }

    @Override
    public void revogarPorDesativacaoPerfil(UUID usuario) {
        banco.update(
                """
                UPDATE identidade.sessoes_usuarios
                SET revogada_em=clock_timestamp(),motivo_revogacao='PERFIL_DESATIVADO'
                WHERE usuario_id=? AND revogada_em IS NULL
                """,
                usuario);
    }
}
