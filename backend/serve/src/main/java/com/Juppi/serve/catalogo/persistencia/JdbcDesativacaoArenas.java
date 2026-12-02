package com.Juppi.serve.catalogo.persistencia;

import com.Juppi.serve.catalogo.dominio.DesativarArenasDoProprietario;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.util.UUID;

@Repository
public class JdbcDesativacaoArenas implements DesativarArenasDoProprietario {
    private final JdbcTemplate banco;

    public JdbcDesativacaoArenas(JdbcTemplate banco) {
        this.banco = banco;
    }

    @Override
    public void desativar(UUID proprietario) {
        banco.update(
                """
                UPDATE catalogo.arenas SET ativa=false,situacao_publicacao='SUSPENSA'
                WHERE proprietario_id=? AND excluido_em IS NULL
                """,
                proprietario);
    }
}
