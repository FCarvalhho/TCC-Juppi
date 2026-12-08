package com.Juppi.serve.catalogo.persistencia;

import com.Juppi.serve.catalogo.dominio.RegistrarAuditoriaModalidades;
import com.Juppi.serve.catalogo.dominio.TipoEventoModalidade;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.util.UUID;

@Repository
public class JdbcAuditoriaModalidades implements RegistrarAuditoriaModalidades {
    private final JdbcTemplate banco;

    public JdbcAuditoriaModalidades(JdbcTemplate banco) {
        this.banco = banco;
    }

    @Override
    public void registrar(UUID usuario, int modalidade, UUID arena, TipoEventoModalidade evento) {
        banco.update(
                "INSERT INTO catalogo.eventos_modalidade(esporte_id,arena_id,usuario_id,acao)"
                        + " VALUES(?,?,?,?)",
                modalidade,
                arena,
                usuario,
                evento.name());
    }
}
