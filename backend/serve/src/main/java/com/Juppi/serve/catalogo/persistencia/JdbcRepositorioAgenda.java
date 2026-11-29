package com.Juppi.serve.catalogo.persistencia;

import com.Juppi.serve.catalogo.dominio.HorarioSemanal;
import com.Juppi.serve.catalogo.dominio.IntervaloOcupado;
import com.Juppi.serve.catalogo.dominio.RepositorioAgenda;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.sql.Time;
import java.sql.Timestamp;
import java.time.Instant;
import java.time.LocalTime;
import java.util.List;
import java.util.UUID;

@Repository
public class JdbcRepositorioAgenda implements RepositorioAgenda {
    private final JdbcTemplate jdbc;

    public JdbcRepositorioAgenda(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public List<HorarioSemanal> funcionamento(UUID quadra) {
        return jdbc.query(
                """
                SELECT dia_da_semana,hora_inicio,hora_fim FROM catalogo.horarios_quadra
                WHERE quadra_id=? AND excluido_em IS NULL ORDER BY dia_da_semana,hora_inicio
                """,
                (rs, n) ->
                        new HorarioSemanal(
                                rs.getInt("dia_da_semana"),
                                rs.getObject("hora_inicio", LocalTime.class),
                                rs.getObject("hora_fim", LocalTime.class)),
                quadra);
    }

    @Override
    public void substituirFuncionamento(UUID quadra, List<HorarioSemanal> horarios) {
        jdbc.update(
                "UPDATE catalogo.horarios_quadra SET excluido_em=now() WHERE quadra_id=? AND"
                        + " excluido_em IS NULL",
                quadra);
        for (var h : horarios)
            jdbc.update(
                    """
                    INSERT INTO catalogo.horarios_quadra(quadra_id,dia_da_semana,hora_inicio,hora_fim) VALUES(?,?,?,?)
                    """,
                    quadra,
                    h.diaDaSemana(),
                    Time.valueOf(h.horaInicio()),
                    Time.valueOf(h.horaFim()));
    }

    @Override
    public List<IntervaloOcupado> ocupacoes(UUID quadra, Instant inicio, Instant fim) {
        return jdbc.query(
                """
                SELECT oc.inicio_em,oc.fim_em FROM reservas.ocupacoes_quadra oc
                JOIN reservas.reservas r ON r.id=oc.reserva_id
                WHERE oc.quadra_id=? AND oc.inicio_em<? AND oc.fim_em>?
                AND NOT(r.status='PAGAMENTO_PENDENTE' AND r.expira_em<=now())
                """,
                (rs, n) ->
                        new IntervaloOcupado(
                                rs.getTimestamp("inicio_em").toInstant(),
                                rs.getTimestamp("fim_em").toInstant()),
                quadra,
                Timestamp.from(fim),
                Timestamp.from(inicio));
    }

    @Override
    public boolean alteracaoAfetaCompromissos(UUID quadra) {
        return Boolean.TRUE.equals(
                jdbc.queryForObject(
                        """
                        SELECT EXISTS(SELECT 1 FROM reservas.reservas r JOIN catalogo.quadras q ON q.id=r.quadra_id
                        JOIN catalogo.arenas a ON a.id=q.arena_id WHERE r.quadra_id=? AND (r.status IN ('SOLICITADA','CONFIRMADA') OR (r.status='PAGAMENTO_PENDENTE' AND r.expira_em>now()))
                        AND r.fim_em>now() AND r.excluido_em IS NULL AND NOT EXISTS(
                        SELECT 1 FROM catalogo.horarios_quadra h WHERE h.quadra_id=q.id AND h.excluido_em IS NULL
                        AND h.dia_da_semana=extract(dow FROM r.inicio_em AT TIME ZONE a.fuso_horario)::int
                        AND (r.inicio_em AT TIME ZONE a.fuso_horario)::time>=h.hora_inicio
                        AND (r.fim_em AT TIME ZONE a.fuso_horario)::time<=h.hora_fim))
                        """,
                        Boolean.class,
                        quadra));
    }
}
