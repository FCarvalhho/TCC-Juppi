package com.Juppi.serve.reservas.persistencia;

import com.Juppi.serve.comum.dominio.Paginacao;
import com.Juppi.serve.reservas.dominio.ModalidadeReserva;
import com.Juppi.serve.reservas.dominio.RepositorioReservas;
import com.Juppi.serve.reservas.dominio.Reserva;
import com.Juppi.serve.reservas.dominio.StatusReserva;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Objects;
import java.util.Optional;
import java.util.UUID;

@Repository
public class JdbcRepositorioReservas implements RepositorioReservas {
    private final JdbcTemplate jdbc;

    public JdbcRepositorioReservas(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    private static final String CONSULTA =
            """
            SELECT r.id,r.quadra_id,r.atleta_id,q.arena_id,a.nome AS nome_arena,q.nome AS nome_quadra,a.fuso_horario,r.esporte_id,
            r.inicio_em,r.fim_em,r.status::text,r.modalidade_reserva,r.preco_total_contratado,r.criado_em,r.confirmada_em,r.motivo_cancelamento,
            r.unidade_cobranca_contratada,r.preco_unitario_contratado,r.duracao_contratada_minutos,r.preco_integral_contratado,r.beneficio_id,r.percentual_beneficio_contratado,r.remarcada_de_id
            FROM reservas.reservas r JOIN catalogo.quadras q ON q.id=r.quadra_id JOIN catalogo.arenas a ON a.id=q.arena_id
            WHERE r.excluido_em IS NULL
            """;
    private static final RowMapper<Reserva> MAPEADOR =
            (rs, n) ->
                    new Reserva(
                            rs.getObject("id", UUID.class),
                            rs.getObject("quadra_id", UUID.class),
                            rs.getObject("atleta_id", UUID.class),
                            rs.getObject("arena_id", UUID.class),
                            rs.getString("nome_arena"),
                            rs.getString("nome_quadra"),
                            rs.getInt("esporte_id"),
                            rs.getTimestamp("inicio_em").toInstant(),
                            rs.getTimestamp("fim_em").toInstant(),
                            rs.getString("fuso_horario"),
                            StatusReserva.valueOf(rs.getString("status")),
                            ModalidadeReserva.valueOf(rs.getString("modalidade_reserva")),
                            rs.getBigDecimal("preco_total_contratado"),
                            rs.getTimestamp("criado_em").toInstant(),
                            rs.getTimestamp("confirmada_em") == null
                                    ? null
                                    : rs.getTimestamp("confirmada_em").toInstant(),
                            rs.getString("motivo_cancelamento"),
                            rs.getString("unidade_cobranca_contratada") == null
                                    ? null
                                    : new com.Juppi.serve.reservas.dominio.CondicoesContratadas(
                                            com.Juppi.serve.catalogo.dominio.UnidadeCobranca
                                                    .valueOf(
                                                            rs.getString(
                                                                    "unidade_cobranca_contratada")),
                                            rs.getBigDecimal("preco_unitario_contratado"),
                                            rs.getInt("duracao_contratada_minutos"),
                                            rs.getBigDecimal("preco_integral_contratado")),
                            rs.getObject("beneficio_id", UUID.class),
                            rs.getBigDecimal("percentual_beneficio_contratado"),
                            rs.getObject("remarcada_de_id", UUID.class));

    @Override
    public Optional<Reserva> buscar(UUID id) {
        return jdbc.query(CONSULTA + " AND r.id=?", MAPEADOR, id).stream().findFirst();
    }

    @Override
    public Optional<Reserva> bloquear(UUID id) {
        return jdbc.query(CONSULTA + " AND r.id=? FOR UPDATE OF r", MAPEADOR, id).stream()
                .findFirst();
    }

    @Override
    public List<Reserva> listarDoAtleta(UUID atleta, Paginacao p) {
        return jdbc.query(
                CONSULTA + " AND r.atleta_id=? ORDER BY r.inicio_em DESC,r.id LIMIT ? OFFSET ?",
                MAPEADOR,
                atleta,
                Paginacao.TAMANHO,
                p.deslocamento());
    }

    @Override
    public List<Reserva> listarDaArena(UUID arena, Paginacao p) {
        return jdbc.query(
                CONSULTA + " AND q.arena_id=? ORDER BY r.inicio_em,r.id LIMIT ? OFFSET ?",
                MAPEADOR,
                arena,
                Paginacao.TAMANHO,
                p.deslocamento());
    }

    @Override
    public void decidir(UUID id, StatusReserva status, String motivo) {
        jdbc.update(
                "UPDATE reservas.reservas SET"
                        + " status=?::reservas.status_reserva,motivo_cancelamento=? WHERE id=?",
                status.name(),
                motivo,
                id);
    }

    @Override
    public int expirarLegado() {
        return Objects.requireNonNull(
                jdbc.queryForObject(
                        "SELECT reservas.juppi_expirar_reservas_pendentes()", Integer.class));
    }
}
