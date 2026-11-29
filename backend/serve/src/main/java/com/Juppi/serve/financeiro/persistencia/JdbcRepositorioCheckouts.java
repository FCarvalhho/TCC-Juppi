package com.Juppi.serve.financeiro.persistencia;

import com.Juppi.serve.catalogo.dominio.ContextoQuadra;
import com.Juppi.serve.financeiro.dominio.CheckoutProvedor;
import com.Juppi.serve.financeiro.dominio.CheckoutReserva;
import com.Juppi.serve.financeiro.dominio.CobrancaProvedor;
import com.Juppi.serve.financeiro.dominio.EstadoCheckout;
import com.Juppi.serve.financeiro.dominio.EventoProvedor;
import com.Juppi.serve.financeiro.dominio.MetodoPagamentoOnline;
import com.Juppi.serve.financeiro.dominio.NovaReservaOnline;
import com.Juppi.serve.financeiro.dominio.RecebimentoOnline;
import com.Juppi.serve.financeiro.dominio.RepositorioCheckouts;
import com.Juppi.serve.financeiro.dominio.SituacaoRecebimentoOnline;
import com.Juppi.serve.reservas.dominio.RepositorioReservas;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Repository;

import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

@Repository
public class JdbcRepositorioCheckouts implements RepositorioCheckouts {
    private final JdbcTemplate jdbc;
    private final RepositorioReservas reservas;

    public JdbcRepositorioCheckouts(JdbcTemplate jdbc, RepositorioReservas reservas) {
        this.jdbc = jdbc;
        this.reservas = reservas;
    }

    private static final String CONSULTA =
            """
            SELECT c.*,r.expira_em AS prazo_efetivo,r.status::text AS estado_reserva
            FROM financeiro.checkouts_reserva c JOIN reservas.reservas r ON r.id=c.reserva_id
            WHERE r.excluido_em IS NULL
            """;
    private final RowMapper<CheckoutReserva> mapeador = this::mapear;

    private CheckoutReserva mapear(java.sql.ResultSet rs, int n) throws java.sql.SQLException {
        return new CheckoutReserva(
                rs.getObject("id", UUID.class),
                reservas.buscar(rs.getObject("reserva_id", UUID.class)).orElseThrow(),
                rs.getObject("chave_idempotencia", UUID.class),
                rs.getString("metodo") == null
                        ? null
                        : MetodoPagamentoOnline.valueOf(rs.getString("metodo")),
                "EXPIRADA".equals(rs.getString("estado_reserva"))
                                && Set.of("CRIANDO", "AGUARDANDO_PAGAMENTO", "EXPIRADO")
                                        .contains(rs.getString("estado"))
                        ? EstadoCheckout.EXPIRADO
                        : EstadoCheckout.valueOf(rs.getString("estado")),
                rs.getTimestamp("prazo_efetivo").toInstant(),
                rs.getString("checkout_externo"),
                rs.getString("url_pagamento"),
                rs.getTimestamp("criado_em").toInstant());
    }

    private static final RowMapper<RecebimentoOnline> RECEBIMENTO =
            (rs, n) ->
                    new RecebimentoOnline(
                            rs.getString("id_pagamento_provedor"),
                            rs.getObject("checkout_id", UUID.class),
                            rs.getBigDecimal("valor"),
                            MetodoPagamentoOnline.valueOf(rs.getString("metodo")),
                            SituacaoRecebimentoOnline.valueOf(rs.getString("situacao")),
                            rs.getBoolean("confirmou_reserva"),
                            rs.getTimestamp("recebido_em").toInstant(),
                            rs.getBigDecimal("valor_reembolso"),
                            rs.getBigDecimal("valor_devolvido"));

    @Override
    public void bloquearChave(UUID atleta, UUID chave) {
        jdbc.queryForObject(
                "SELECT pg_advisory_xact_lock(hashtextextended(?,0))",
                Object.class,
                "juppi-checkout:" + atleta + ":" + chave);
    }

    @Override
    public Optional<CheckoutReserva> porChave(UUID atleta, UUID chave) {
        return jdbc
                .query(
                        CONSULTA + " AND c.atleta_id=? AND c.chave_idempotencia=?",
                        mapeador,
                        atleta,
                        chave)
                .stream()
                .findFirst();
    }

    @Override
    public Optional<CheckoutReserva> buscar(UUID id) {
        return jdbc.query(CONSULTA + " AND c.id=?", mapeador, id).stream().findFirst();
    }

    @Override
    public Optional<CheckoutReserva> porCheckoutExterno(String id) {
        return jdbc.query(CONSULTA + " AND c.checkout_externo=?", mapeador, id).stream()
                .findFirst();
    }

    @Override
    public CheckoutReserva criar(
            UUID atleta,
            UUID chave,
            NovaReservaOnline d,
            ContextoQuadra q,
            java.math.BigDecimal valorAPagar) {
        var orcamento = q.cobranca().orcar(d.quantidadeHoras());
        UUID reserva =
                jdbc.queryForObject(
                        """
                        INSERT INTO reservas.reservas(quadra_id,atleta_id,esporte_id,inicio_em,fim_em,preco_total_contratado,
                            percentual_pagamento_contratado,modalidade_reserva,regra_pagamento,beneficio_id)
                        VALUES(?,?,?,?,?, ?,100,'ONLINE','INTEGRAL_V1',?) RETURNING id
                        """,
                        UUID.class,
                        q.id(),
                        atleta,
                        d.esporteId(),
                        d.inicio(),
                        d.inicio().plusMinutes(orcamento.duracaoMinutos()),
                        valorAPagar,
                        d.beneficioId());
        UUID id =
                jdbc.queryForObject(
                        """
                        INSERT INTO financeiro.checkouts_reserva(reserva_id,atleta_id,chave_idempotencia,metodo,expira_em)
                        SELECT id,atleta_id,?, ?,expira_em FROM reservas.reservas WHERE id=? RETURNING id
                        """,
                        UUID.class,
                        chave,
                        d.metodo() == null ? null : d.metodo().name(),
                        reserva);
        evento(id, atleta, "CHECKOUT_CRIADO", null);
        return buscar(id).orElseThrow();
    }

    @Override
    public void vincular(UUID id, CheckoutProvedor externo) {
        jdbc.update(
                """
                UPDATE financeiro.checkouts_reserva SET checkout_externo=?,url_pagamento=?,estado='AGUARDANDO_PAGAMENTO'
                WHERE id=? AND checkout_externo IS NULL
                """,
                externo.id(),
                externo.url(),
                id);
        if (externo.expiraEm() != null)
            jdbc.update(
                    """
                    UPDATE reservas.reservas SET expira_em=LEAST(expira_em,?)
                    WHERE status='PAGAMENTO_PENDENTE' AND id=(SELECT reserva_id FROM financeiro.checkouts_reserva WHERE id=?)
                    """,
                    externo.expiraEm().atOffset(ZoneOffset.UTC),
                    id);
        evento(id, null, "CHECKOUT_VINCULADO", null);
    }

    @Override
    public void falharCriacao(UUID id, boolean indeterminado) {
        jdbc.update(
                "UPDATE financeiro.checkouts_reserva SET estado=? WHERE id=? AND checkout_externo"
                        + " IS NULL",
                indeterminado ? "CRIACAO_INDETERMINADA" : "FALHA_CRIACAO",
                id);
        if (!indeterminado) expirarReservaPendente(id);
        evento(id, null, indeterminado ? "CRIACAO_INDETERMINADA" : "FALHA_CRIACAO", null);
    }

    @Override
    public Optional<RecebimentoOnline> recebimento(String id) {
        return jdbc
                .query(
                        "SELECT * FROM financeiro.recebimentos_online WHERE"
                                + " id_pagamento_provedor=?",
                        RECEBIMENTO,
                        id)
                .stream()
                .findFirst();
    }

    @Override
    public List<RecebimentoOnline> recebimentos(UUID checkout) {
        return jdbc.query(
                "SELECT * FROM financeiro.recebimentos_online WHERE checkout_id=? ORDER BY"
                        + " recebido_em,id_pagamento_provedor",
                RECEBIMENTO,
                raizFinanceira(checkout));
    }

    @Override
    public void registrarRecebimento(
            UUID checkout, CobrancaProvedor p, boolean confirmar, String motivo) {
        jdbc.update(
                """
                INSERT INTO financeiro.recebimentos_online(id_pagamento_provedor,checkout_id,valor,metodo,confirmou_reserva,situacao,motivo_reembolso,valor_reembolso)
                VALUES(?,?,?,?,?,?,?,?)
                """,
                p.id(),
                checkout,
                p.valor(),
                p.metodo().name(),
                confirmar,
                confirmar ? "PAGO" : "REEMBOLSO_PENDENTE",
                confirmar ? null : motivo,
                confirmar ? java.math.BigDecimal.ZERO : p.valor());
        jdbc.update(
                "UPDATE financeiro.checkouts_reserva SET estado='CONCLUIDO' WHERE id=?", checkout);
        if (confirmar) {
            jdbc.update(
                    """
                    UPDATE reservas.reservas SET status='CONFIRMADA'
                    WHERE id=(SELECT reserva_id FROM financeiro.checkouts_reserva WHERE id=?)
                    """,
                    checkout);
            evento(checkout, null, "PAGAMENTO_CONFIRMADO", null);
        } else {
            expirarReservaPendente(checkout);
            evento(checkout, null, "REEMBOLSO_SOLICITADO", motivo);
        }
    }

    @Override
    public void cancelar(UUID checkout, UUID ator, String motivo, int percentualReembolso) {
        jdbc.update(
                """
                UPDATE reservas.reservas SET status='CANCELADA_PELO_ATLETA',motivo_cancelamento=?
                WHERE id=(SELECT reserva_id FROM financeiro.checkouts_reserva WHERE id=?)
                """,
                motivo,
                checkout);
        jdbc.update(
                """
                UPDATE financeiro.recebimentos_online SET situacao='REEMBOLSO_PENDENTE',motivo_reembolso='CANCELAMENTO_ATLETA',valor_reembolso=round(valor*?/100,2)
                WHERE checkout_id=? AND situacao='PAGO'
                """,
                percentualReembolso,
                raizFinanceira(checkout));
        evento(checkout, ator, "CANCELAMENTO_ATLETA", motivo);
    }

    @Override
    public void encerrarSemPagamento(UUID checkout) {
        expirarReservaPendente(checkout);
    }

    private void expirarReservaPendente(UUID checkout) {
        jdbc.update(
                """
                UPDATE reservas.reservas SET expira_em=LEAST(expira_em,transaction_timestamp()-interval '1 millisecond')
                WHERE status='PAGAMENTO_PENDENTE' AND id=(SELECT reserva_id FROM financeiro.checkouts_reserva WHERE id=?)
                """,
                checkout);
        jdbc.update(
                """
                UPDATE reservas.reservas SET status='EXPIRADA'
                WHERE status='PAGAMENTO_PENDENTE' AND id=(SELECT reserva_id FROM financeiro.checkouts_reserva WHERE id=?)
                """,
                checkout);
    }

    @Override
    public List<UUID> proximosParaSincronizar() {
        return jdbc.query(
                """
                SELECT c.id FROM financeiro.checkouts_reserva c JOIN reservas.reservas r ON r.id=c.reserva_id
                WHERE c.checkout_externo IS NOT NULL AND (c.ultima_sincronizacao IS NULL OR c.ultima_sincronizacao<clock_timestamp()-interval '60 seconds')
                  AND (r.status='PAGAMENTO_PENDENTE' OR c.criado_em>clock_timestamp()-interval '1 day')
                ORDER BY c.ultima_sincronizacao NULLS FIRST,c.criado_em LIMIT 20
                """,
                (rs, n) -> rs.getObject(1, UUID.class));
    }

    @Override
    public void registrarSincronizacao(UUID checkout) {
        jdbc.update(
                "UPDATE financeiro.checkouts_reserva SET ultima_sincronizacao=clock_timestamp()"
                        + " WHERE id=?",
                checkout);
    }

    @Override
    public List<RecebimentoOnline> reembolsosPendentes() {
        return jdbc.query(
                """
                SELECT * FROM financeiro.recebimentos_online WHERE situacao NOT IN ('PAGO','REEMBOLSADO')
                  AND (ultima_tentativa IS NULL OR ultima_tentativa<clock_timestamp()-interval '60 seconds')
                ORDER BY ultima_tentativa NULLS FIRST,recebido_em LIMIT 100
                """,
                RECEBIMENTO);
    }

    @Override
    public boolean reivindicarReembolso(String id) {
        return jdbc.update(
                        """
                        UPDATE financeiro.recebimentos_online SET situacao='SOLICITANDO_REEMBOLSO',ultima_tentativa=clock_timestamp()
                        WHERE id_pagamento_provedor=? AND situacao='REEMBOLSO_PENDENTE'
                        """,
                        id)
                == 1;
    }

    @Override
    public void atualizarReembolso(String id, SituacaoRecebimentoOnline situacao) {
        int total =
                jdbc.update(
                        """
                        UPDATE financeiro.recebimentos_online SET situacao=?,ultima_tentativa=clock_timestamp(),
                            reembolsado_em=CASE WHEN ?='REEMBOLSADO' THEN COALESCE(reembolsado_em,clock_timestamp()) ELSE reembolsado_em END
                        WHERE id_pagamento_provedor=? AND situacao NOT IN ('REEMBOLSADO','PAGO')
                        """,
                        situacao.name(),
                        situacao.name(),
                        id);
        if (total > 0 && situacao == SituacaoRecebimentoOnline.REEMBOLSADO)
            recebimento(id)
                    .ifPresent(r -> evento(r.checkoutId(), null, "REEMBOLSO_CONCLUIDO", null));
    }

    @Override
    public void conciliarEstornos(CobrancaProvedor p) {
        jdbc.update(
                "UPDATE financeiro.recebimentos_online SET valor_devolvido=GREATEST(valor_devolvido,?),estornos_provedor=?::jsonb WHERE id_pagamento_provedor=?",
                p.valorDevolvido(),
                tools.jackson.databind.json.JsonMapper.builder()
                        .build()
                        .writeValueAsString(p.estornos()),
                p.id());
    }

    private UUID raizFinanceira(UUID checkout) {
        return jdbc.queryForObject(
                "SELECT COALESCE(origem_financeira_id,id) FROM financeiro.checkouts_reserva WHERE id=?",
                UUID.class,
                checkout);
    }

    public Optional<CheckoutReserva> porReserva(UUID reserva) {
        return jdbc.query(CONSULTA + " AND c.reserva_id=?", mapeador, reserva).stream().findFirst();
    }

    public void confirmarSemCobranca(UUID checkout) {
        jdbc.update(
                "UPDATE reservas.reservas SET status='CONFIRMADA' WHERE id=(SELECT reserva_id FROM financeiro.checkouts_reserva WHERE id=?)",
                checkout);
        jdbc.update(
                "UPDATE financeiro.checkouts_reserva SET estado='CONCLUIDO' WHERE id=?", checkout);
        evento(checkout, null, "CONFIRMACAO_SEM_COBRANCA", null);
    }

    public void solicitarReembolsoIntegral(UUID reserva) {
        var c = porReserva(reserva).orElseThrow();
        jdbc.update(
                "UPDATE financeiro.recebimentos_online SET situacao='REEMBOLSO_PENDENTE',valor_reembolso=valor,motivo_reembolso='CANCELAMENTO_ARENA' WHERE checkout_id=? AND situacao='PAGO'",
                raizFinanceira(c.id()));
        evento(c.id(), null, "REEMBOLSO_ARENA_SOLICITADO", null);
    }

    @Override
    public void receberEvento(EventoProvedor e) {
        jdbc.update(
                """
                INSERT INTO financeiro.eventos_asaas(id,tipo,checkout_externo,cobranca_externa,referencia_externa)
                VALUES(?,?,?,?,?) ON CONFLICT(id) DO NOTHING
                """,
                e.id(),
                e.tipo(),
                e.checkoutExterno(),
                e.cobrancaExterna(),
                e.referenciaExterna());
    }

    @Override
    public List<EventoProvedor> eventosPendentes() {
        return jdbc.query(
                """
                SELECT * FROM financeiro.eventos_asaas WHERE processado_em IS NULL
                  AND (ultima_tentativa IS NULL OR ultima_tentativa<clock_timestamp()-interval '60 seconds')
                ORDER BY ultima_tentativa NULLS FIRST,recebido_em LIMIT 20
                """,
                (rs, n) ->
                        new EventoProvedor(
                                rs.getString("id"),
                                rs.getString("tipo"),
                                rs.getString("checkout_externo"),
                                rs.getString("cobranca_externa"),
                                rs.getString("referencia_externa")));
    }

    @Override
    public void concluirEvento(String id) {
        jdbc.update(
                "UPDATE financeiro.eventos_asaas SET processado_em=clock_timestamp() WHERE id=?",
                id);
    }

    @Override
    public void adiarEvento(String id) {
        jdbc.update(
                "UPDATE financeiro.eventos_asaas SET"
                        + " ultima_tentativa=clock_timestamp(),tentativas=tentativas+1 WHERE id=?",
                id);
    }

    private void evento(UUID checkout, UUID ator, String tipo, String motivo) {
        jdbc.update(
                "INSERT INTO financeiro.eventos_pagamento(checkout_id,ator_id,tipo,motivo)"
                        + " VALUES(?,?,?,?)",
                checkout,
                ator,
                tipo,
                motivo);
    }
}
