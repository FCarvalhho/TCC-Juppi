package com.Juppi.serve.catalogo.persistencia;

import com.Juppi.serve.identidade.dominio.ValidarModalidadesInteresse;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.util.Collections;
import java.util.List;

@Repository
public class JdbcValidacaoModalidadesInteresse implements ValidarModalidadesInteresse {
    private final JdbcTemplate banco;

    public JdbcValidacaoModalidadesInteresse(JdbcTemplate banco) {
        this.banco = banco;
    }

    @Override
    public boolean existem(List<Integer> modalidades) {
        if (modalidades.isEmpty()) return true;
        String marcadores = String.join(",", Collections.nCopies(modalidades.size(), "?"));
        return banco.queryForObject(
                        "SELECT count(*) FROM catalogo.esportes e WHERE e.id IN ("
                                + marcadores
                                + ") AND "
                                + VisibilidadeModalidadeSql.PUBLICA,
                        Integer.class,
                        modalidades.toArray())
                == modalidades.size();
    }
}
