package com.Juppi.serve.reservas.persistencia;

import com.Juppi.serve.comum.dominio.Paginacao;
import com.Juppi.serve.reservas.dominio.*;

import org.springframework.jdbc.core.*;
import org.springframework.stereotype.Repository;

import java.util.*;

@Repository
public class JdbcRepositorioBeneficios implements RepositorioBeneficios {
    private final JdbcTemplate banco;

    public JdbcRepositorioBeneficios(JdbcTemplate banco) {
        this.banco = banco;
    }

    private static final RowMapper<BeneficioReserva> MAPEADOR =
            (r, n) ->
                    new BeneficioReserva(
                            r.getObject("id", UUID.class),
                            r.getObject("arena_id", UUID.class),
                            r.getObject("atleta_id", UUID.class),
                            r.getObject("reserva_origem_id", UUID.class),
                            r.getBigDecimal("percentual"),
                            r.getTimestamp("concedido_em").toInstant(),
                            r.getTimestamp("expira_em").toInstant(),
                            r.getObject("retida_reserva_id", UUID.class),
                            r.getObject("consumida_reserva_id", UUID.class));

    public Optional<BeneficioReserva> buscar(UUID id) {
        return banco.query("SELECT * FROM reservas.beneficios WHERE id=?", MAPEADOR, id).stream()
                .findFirst();
    }

    public List<BeneficioReserva> listar(UUID atleta, Paginacao pagina) {
        return banco.query(
                "SELECT * FROM reservas.beneficios WHERE atleta_id=? ORDER BY concedido_em DESC,id LIMIT ? OFFSET ?",
                MAPEADOR,
                atleta,
                Paginacao.TAMANHO,
                pagina.deslocamento());
    }
}
