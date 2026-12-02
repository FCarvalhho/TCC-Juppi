package com.Juppi.serve.reservas.persistencia;

import com.Juppi.serve.reservas.dominio.*;

import org.springframework.jdbc.core.*;
import org.springframework.stereotype.Repository;

import java.time.OffsetDateTime;
import java.util.*;

@Repository
public class JdbcRepositorioTratamentoReservas implements RepositorioTratamentoReservas {
    private final JdbcTemplate banco;

    public JdbcRepositorioTratamentoReservas(JdbcTemplate banco) {
        this.banco = banco;
    }

    private static final RowMapper<CancelamentoArena> MAPEADOR =
            (r, n) ->
                    new CancelamentoArena(
                            r.getObject("reserva_id", UUID.class),
                            r.getObject("responsavel_id", UUID.class),
                            r.getString("motivo"),
                            r.getTimestamp("cancelada_em").toInstant(),
                            r.getTimestamp("prazo_escolha").toInstant(),
                            DecisaoCancelamentoArena.valueOf(r.getString("decisao")),
                            r.getObject("nova_reserva_id", UUID.class));

    public Optional<CancelamentoArena> buscar(UUID reserva) {
        return banco
                .query(
                        "SELECT * FROM reservas.cancelamentos_arena WHERE reserva_id=?",
                        MAPEADOR,
                        reserva)
                .stream()
                .findFirst();
    }

    public void cancelar(UUID responsavel, UUID reserva, DadosCancelamentoArena dados) {
        banco.update(
                "INSERT INTO reservas.cancelamentos_arena(reserva_id,responsavel_id,motivo,percentual_beneficio,validade_semanas) VALUES(?,?,?,?,?)",
                reserva,
                responsavel,
                dados.motivo(),
                dados.percentualBeneficio(),
                dados.validadeSemanas());
        banco.update(
                "UPDATE reservas.reservas SET status='CANCELADA_PELO_PROPRIETARIO',motivo_cancelamento=? WHERE id=?",
                dados.motivo(),
                reserva);
        evento(reserva, responsavel, "CANCELAMENTO_ONLINE_ARENA", dados.motivo());
    }

    public void escolherReembolso(UUID reserva, UUID ator, boolean automatico) {
        int atualizadas =
                banco.update(
                        "UPDATE reservas.cancelamentos_arena SET decisao='REEMBOLSO',automatica=?,decidida_em=clock_timestamp() WHERE reserva_id=? AND decisao='AGUARDANDO'",
                        automatico,
                        reserva);
        if (atualizadas != 1)
            throw new IllegalStateException("Escolha de cancelamento concorrente.");
        evento(reserva, ator, automatico ? "REEMBOLSO_AUTOMATICO" : "ESCOLHA_REEMBOLSO", null);
    }

    public UUID remarcar(UUID origem, UUID quadra, OffsetDateTime inicio, UUID ator) {
        UUID nova = UUID.randomUUID();
        banco.update(
                "UPDATE reservas.cancelamentos_arena SET decisao='REMARCADA',nova_reserva_id=?,decidida_em=clock_timestamp() WHERE reserva_id=? AND decisao='AGUARDANDO'",
                nova,
                origem);
        banco.update(
                """
                INSERT INTO reservas.reservas(id,quadra_id,atleta_id,esporte_id,inicio_em,fim_em,preco_total_contratado,
                    percentual_pagamento_contratado,modalidade_reserva,regra_pagamento,remarcada_de_id)
                SELECT ?,?,atleta_id,esporte_id,?::timestamptz,?::timestamptz+(fim_em-inicio_em),preco_total_contratado,
                    100,'ONLINE','INTEGRAL_V1',id FROM reservas.reservas WHERE id=?
                """,
                nova,
                quadra,
                inicio,
                inicio,
                origem);
        UUID checkout =
                banco.queryForObject(
                        """
                        INSERT INTO financeiro.checkouts_reserva(reserva_id,atleta_id,chave_idempotencia,metodo,expira_em,origem_financeira_id)
                        SELECT r.id,r.atleta_id,gen_random_uuid(),c.metodo,r.expira_em,COALESCE(c.origem_financeira_id,c.id)
                        FROM reservas.reservas r JOIN financeiro.checkouts_reserva c ON c.reserva_id=r.remarcada_de_id WHERE r.id=? RETURNING id
                        """,
                        UUID.class,
                        nova);
        banco.update("UPDATE reservas.reservas SET status='CONFIRMADA' WHERE id=?", nova);
        banco.update(
                "UPDATE financeiro.checkouts_reserva SET estado='CONCLUIDO' WHERE id=?", checkout);
        evento(origem, ator, "REMARCACAO", null);
        evento(nova, ator, "REMARCACAO", null);
        return checkout;
    }

    public List<UUID> escolhasVencidas() {
        return banco.query(
                "SELECT reserva_id FROM reservas.cancelamentos_arena WHERE decisao='AGUARDANDO' AND prazo_escolha<=clock_timestamp() ORDER BY prazo_escolha,reserva_id LIMIT 100",
                (r, n) -> r.getObject(1, UUID.class));
    }

    private void evento(UUID reserva, UUID ator, String tipo, String motivo) {
        banco.update(
                "INSERT INTO reservas.eventos_reserva(reserva_id,ator_id,tipo,motivo) VALUES(?,?,?,?)",
                reserva,
                ator,
                tipo,
                motivo);
    }
}
