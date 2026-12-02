package com.Juppi.serve.reservas.persistencia;

import com.Juppi.serve.reservas.dominio.ModalidadeReserva;
import com.Juppi.serve.reservas.dominio.ModoInicioPresencial;
import com.Juppi.serve.reservas.dominio.RegistroPresencial;
import com.Juppi.serve.reservas.dominio.RepositorioPresenciais;
import com.Juppi.serve.reservas.dominio.RepositorioReservas;
import com.Juppi.serve.reservas.dominio.ReservaPresencial;
import com.Juppi.serve.reservas.dominio.SituacaoRecebimentoPresencial;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.Optional;
import java.util.UUID;

@Repository
public class JdbcRepositorioPresenciais implements RepositorioPresenciais {
    private final JdbcTemplate jdbc;
    private final RepositorioReservas reservas;

    public JdbcRepositorioPresenciais(JdbcTemplate jdbc, RepositorioReservas reservas) {
        this.jdbc = jdbc;
        this.reservas = reservas;
    }

    public UUID criar(
            UUID ator,
            RegistroPresencial d,
            OffsetDateTime inicio,
            com.Juppi.serve.catalogo.dominio.OrcamentoEspaco orcamento) {
        return jdbc.queryForObject(
                """
                INSERT INTO reservas.reservas(quadra_id,esporte_id,inicio_em,fim_em,status,
                    preco_total_contratado,percentual_pagamento_contratado,modalidade_reserva,
                    registrada_por_usuario_id,cliente_nome,cliente_cpf,presencial_inicio_imediato)
                VALUES(?,?,?,?,'CONFIRMADA',?,0,'PRESENCIAL',?,?,?,?) RETURNING id
                """,
                UUID.class,
                d.quadraId(),
                d.esporteId(),
                inicio,
                inicio.plusMinutes(orcamento.duracaoMinutos()),
                orcamento.precoIntegral(),
                ator,
                d.nomeCliente(),
                d.cpfCliente(),
                d.modoInicio() == ModoInicioPresencial.IMEDIATO);
    }

    public Optional<ReservaPresencial> buscar(UUID id) {
        return reservas.buscar(id)
                .filter(r -> r.modalidadeReserva() == ModalidadeReserva.PRESENCIAL)
                .flatMap(r ->
                        jdbc
                                .query(
                                        """
                                        SELECT r.registrada_por_usuario_id,r.bloqueada_em,r.cliente_nome,r.cliente_cpf,
                                            p.valor,p.recebido_por,p.recebido_em
                                        FROM reservas.reservas r LEFT JOIN reservas.recebimentos_presenciais p ON p.reserva_id=r.id
                                        WHERE r.id=?
                                        """,
                                        (rs, n) ->
                                                new ReservaPresencial(
                                                        r,
                                                        rs.getObject(1, UUID.class),
                                                        rs.getTimestamp(2) == null
                                                                ? null
                                                                : rs.getTimestamp(2).toInstant(),
                                                        rs.getString(3),
                                                        rs.getString(4),
                                                        rs.getBigDecimal(5) == null
                                                                ? SituacaoRecebimentoPresencial
                                                                        .PENDENTE
                                                                : SituacaoRecebimentoPresencial
                                                                        .RECEBIDO,
                                                        rs.getBigDecimal(5),
                                                        rs.getObject(6, UUID.class),
                                                        rs.getTimestamp(7) == null
                                                                ? null
                                                                : rs.getTimestamp(7).toInstant()),
                                        id)
                                .stream()
                                .findFirst());
    }

    public void receber(UUID reserva, UUID ator, BigDecimal valor) {
        jdbc.update(
                "INSERT INTO reservas.recebimentos_presenciais(reserva_id,recebido_por,valor)"
                        + " VALUES(?,?,?)",
                reserva,
                ator,
                valor);
        evento(reserva, ator, "RECEBIMENTO_DINHEIRO", null);
    }

    public void cancelar(UUID reserva, UUID ator, String motivo) {
        jdbc.update(
                """
                UPDATE reservas.reservas SET status='CANCELADA_PELO_PROPRIETARIO',motivo_cancelamento=?
                WHERE id=?
                """,
                motivo,
                reserva);
        evento(reserva, ator, "CANCELAMENTO_PRESENCIAL", motivo);
    }

    private void evento(UUID reserva, UUID ator, String tipo, String motivo) {
        jdbc.update(
                "INSERT INTO reservas.eventos_reserva(reserva_id,ator_id,tipo,motivo)"
                        + " VALUES(?,?,?,?)",
                reserva,
                ator,
                tipo,
                motivo);
    }
}
