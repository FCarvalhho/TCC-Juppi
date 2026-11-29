package com.Juppi.serve.identidade.persistencia;

import com.Juppi.serve.identidade.dominio.ConsultarPendenciasPerfil;
import com.Juppi.serve.identidade.dominio.PapelUsuario;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.util.UUID;

@Repository
public class JdbcConsultaPendenciasPerfil implements ConsultarPendenciasPerfil {
    private final JdbcTemplate banco;

    public JdbcConsultaPendenciasPerfil(JdbcTemplate banco) {
        this.banco = banco;
    }

    @Override
    public boolean possuiPendencias(UUID usuario, PapelUsuario perfil) {
        return Boolean.TRUE.equals(
                banco.queryForObject(
                        "SELECT"
                                + " identidade.juppi_perfil_tem_pendencias(?,?::identidade.papel_usuario)",
                        Boolean.class,
                        usuario,
                        perfil.name()));
    }
}
