package com.Juppi.serve.reservas.persistencia;

import com.Juppi.serve.reservas.dominio.ConfiguracaoReservas;
import com.Juppi.serve.reservas.dominio.RepositorioConfiguracaoReservas;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.util.UUID;

@Repository
public class JdbcRepositorioConfiguracaoReservas implements RepositorioConfiguracaoReservas {
    private final JdbcTemplate jdbc;

    public JdbcRepositorioConfiguracaoReservas(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public ConfiguracaoReservas buscar(UUID arena) {
        return jdbc
                .query(
                        "SELECT antecedencia_minutos FROM catalogo.configuracoes_reserva WHERE"
                                + " arena_id=?",
                        (rs, n) -> new ConfiguracaoReservas(arena, rs.getInt(1)),
                        arena)
                .stream()
                .findFirst()
                .orElseGet(
                        () -> new ConfiguracaoReservas(arena, ConfiguracaoReservas.PADRAO_MINUTOS));
    }

    public void salvar(ConfiguracaoReservas c, UUID ator) {
        jdbc.update(
                """
                INSERT INTO catalogo.configuracoes_reserva(arena_id,antecedencia_minutos,alterada_por)
                VALUES(?,?,?) ON CONFLICT(arena_id) DO UPDATE
                SET antecedencia_minutos=EXCLUDED.antecedencia_minutos,alterada_por=EXCLUDED.alterada_por,alterada_em=clock_timestamp()
                """,
                c.arenaId(),
                c.antecedenciaMinutos(),
                ator);
    }
}
