package com.Juppi.serve.catalogo.persistencia;

import com.Juppi.serve.catalogo.dominio.ConsultarPendenciasCatalogo;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.util.UUID;

@Repository
public class JdbcPendenciasCatalogo implements ConsultarPendenciasCatalogo {
    private final JdbcTemplate banco;

    public JdbcPendenciasCatalogo(JdbcTemplate banco) {
        this.banco = banco;
    }

    @Override
    public boolean possuiPendencias(UUID arena, UUID quadra) {
        return Boolean.TRUE.equals(
                banco.queryForObject(
                        "SELECT catalogo.juppi_recurso_tem_pendencias(?::uuid,?::uuid)",
                        Boolean.class,
                        arena,
                        quadra));
    }

    @Override
    public boolean possuiCompromissos(UUID arena, UUID quadra, Integer esporte) {
        return Boolean.TRUE.equals(
                banco.queryForObject(
                        "SELECT catalogo.juppi_recurso_tem_compromissos(?::uuid,?::uuid,?::int)",
                        Boolean.class,
                        arena,
                        quadra,
                        esporte));
    }
}
