package com.Juppi.serve.integracao;

import static org.junit.jupiter.api.Assertions.*;

import com.Juppi.serve.financeiro.aplicacao.ProcessarPagamentos;
import com.Juppi.serve.financeiro.dominio.*;
import com.Juppi.serve.reservas.aplicacao.ExpirarReservas;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.*;

import java.math.BigDecimal;
import java.time.*;
import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.*;

@SpringBootTest(
        webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT,
        properties = {
            "spring.config.name=application-integration", "juppi.admin.inicializar=false",
            "juppi.pagamentos.habilitado=true", "juppi.pagamentos.intervalo-ms=60000000",
            "juppi.pagamentos.asaas.webhook-token=token-apenas-de-teste-sem-valor-real-123456"
        })
@Import(PagamentosOnlineIntegrationTest.Simulacao.class)
class PagamentosOnlineIntegrationTest extends SuporteApiIntegration {
    static final String TOKEN = "token-apenas-de-teste-sem-valor-real-123456";

    @TestConfiguration(proxyBeanMethods = false)
    static class Simulacao {
        @Bean
        @Primary
        GatewaySimulado gatewaySimulado() {
            return new GatewaySimulado();
        }
    }

    @Autowired GatewaySimulado gateway;
    @Autowired ProcessarPagamentos processamento;
    @Autowired ExpirarReservas expirar;

    @ParameterizedTest
    @CsvSource({"America/Sao_Paulo, PIX", "America/Manaus, CARTAO_CREDITO"})
    void reservasECheckoutsInformamFusoDaArenaSemDeslocarInstantes(
            String fusoHorario, String metodo) throws Exception {
        var c = cenario(ZoneId.of(fusoHorario));
        var inicio = OffsetDateTime.parse(c.inicio()).withHour(12);
        var entrada = new HashMap<>(dados(c, metodo));
        entrada.put("inicio", inicio.toString());
        entrada.put("quantidadeHoras", 3);
        var disponiveis =
                lista(
                        requisitar(
                                "GET",
                                "/catalogo/quadras/"
                                        + c.quadra()
                                        + "/disponibilidade?data="
                                        + inicio.toLocalDate(),
                                null,
                                null,
                                200));
        assertTrue(
                disponiveis.stream()
                        .anyMatch(h ->
                                OffsetDateTime.parse(h.get("inicio").toString())
                                        .toInstant()
                                        .equals(inicio.toInstant())));

        var checkout = obj(online(c, entrada, UUID.randomUUID(), 201));
        var reserva = reserva(checkout);
        String reservaId = reserva.get("id").toString();
        verificarHorarioReserva(reserva, fusoHorario, inicio, 3);
        assertEquals(300, ((Number) reserva.get("precoTotal")).intValue());
        verificarHorarioReserva(
                obj(requisitar("GET", "/reservas/" + reservaId, c.atleta().token(), null, 200)),
                fusoHorario,
                inicio,
                3);
        verificarHorarioReserva(
                lista(requisitar("GET", "/reservas/minhas", c.atleta().token(), null, 200)).stream()
                        .filter(r -> reservaId.equals(r.get("id")))
                        .findFirst()
                        .orElseThrow(),
                fusoHorario,
                inicio,
                3);
        verificarHorarioReserva(
                lista(
                                requisitar(
                                        "GET",
                                        "/gestao/arenas/" + c.arena() + "/reservas",
                                        c.gestor().token(),
                                        null,
                                        200))
                        .stream()
                        .filter(r -> reservaId.equals(r.get("id")))
                        .findFirst()
                        .orElseThrow(),
                fusoHorario,
                inicio,
                3);
        verificarHorarioReserva(
                reserva(
                        obj(
                                requisitar(
                                        "GET",
                                        "/reservas/online/" + checkout.get("id"),
                                        c.atleta().token(),
                                        null,
                                        200))),
                fusoHorario,
                inicio,
                3);

        UUID checkoutId = UUID.fromString(checkout.get("id").toString());
        gateway.alterar(checkoutId, null, "RECEIVED");
        var confirmada = reserva(sincronizar(c, checkoutId));
        verificarHorarioReserva(confirmada, fusoHorario, inicio, 3);
        assertEquals("CONFIRMADA", confirmada.get("status"));
        assertEquals(300, ((Number) confirmada.get("precoTotal")).intValue());

        var inicioPresencial = inicio.plusDays(1);
        var presencial =
                obj(
                        requisitar(
                                "POST",
                                "/gestao/arenas/" + c.arena() + "/reservas-presenciais",
                                c.gestor().token(),
                                Map.of(
                                        "quadraId",
                                        c.quadra(),
                                        "esporteId",
                                        c.esporte(),
                                        "modoInicio",
                                        "AGENDADO",
                                        "inicio",
                                        inicioPresencial.toString(),
                                        "quantidadeHoras",
                                        3),
                                201));
        verificarHorarioReserva(reserva(presencial), fusoHorario, inicioPresencial, 3);
        verificarHorarioReserva(
                reserva(
                        obj(
                                requisitar(
                                        "GET",
                                        "/gestao/reservas-presenciais/"
                                                + reserva(presencial).get("id"),
                                        c.gestor().token(),
                                        null,
                                        200))),
                fusoHorario,
                inicioPresencial,
                3);
    }

    private void verificarHorarioReserva(
            Map<String, Object> reserva, String fusoHorario, OffsetDateTime inicio, int horas) {
        assertEquals(fusoHorario, reserva.get("fusoHorario"));
        assertEquals(inicio.toInstant().toString(), reserva.get("inicio"));
        assertEquals(inicio.plusHours(horas).toInstant().toString(), reserva.get("fim"));
        assertEquals(
                inicio.toLocalDateTime(),
                Instant.parse(reserva.get("inicio").toString())
                        .atZone(ZoneId.of(reserva.get("fusoHorario").toString()))
                        .toLocalDateTime());
    }

    @Test
    void reservaPertoDaPartidaTemAvisoEDevolveMetadeArredondadaAFavorDoAtleta() throws Exception {
        var c = cenario();
        requisitar(
                "PUT",
                "/gestao/quadras/" + c.quadra(),
                c.gestor().token(),
                Map.of("nome", "Preço fracionado", "esporteId", c.esporte(), "precoHora", 30.01),
                200);
        var entrada = new HashMap<>(dados(c, "PIX"));
        entrada.put(
                "inicio",
                ZonedDateTime.now(c.fuso())
                        .plusHours(2)
                        .withSecond(0)
                        .withNano(0)
                        .toOffsetDateTime()
                        .toString());
        long antes =
                contar(
                        "SELECT count(*) FROM reservas.reservas WHERE atleta_id=?::uuid",
                        c.atleta().id().toString());
        var previa =
                obj(
                        requisitar(
                                "POST",
                                "/reservas/online/previa",
                                c.atleta().token(),
                                entrada,
                                200));
        assertTrue(((String) previa.get("avisoPagamento")).contains("50%"));
        assertEquals(
                antes,
                contar(
                        "SELECT count(*) FROM reservas.reservas WHERE atleta_id=?::uuid",
                        c.atleta().id().toString()));
        UUID id =
                UUID.fromString((String) obj(online(c, entrada, UUID.randomUUID(), 201)).get("id"));
        var p = gateway.alterar(id, null, "RECEIVED");
        sincronizar(c, id);
        var calculo =
                obj(
                        requisitar(
                                "GET",
                                "/reservas/online/" + id + "/previa-cancelamento",
                                c.atleta().token(),
                                null,
                                200));
        assertEquals(50, ((Number) calculo.get("percentualReembolso")).intValue());
        assertEquals(
                0,
                new BigDecimal("15.01")
                        .compareTo(new BigDecimal(calculo.get("valorReembolso").toString())));
        var fim =
                obj(
                        requisitar(
                                "POST",
                                "/reservas/online/" + id + "/cancelar",
                                c.atleta().token(),
                                Map.of("motivo", "Teste perto da partida"),
                                200));
        var recibo = recebimentos(fim).getFirst();
        assertEquals("REEMBOLSADO", recibo.get("situacao"));
        assertEquals(
                0,
                new BigDecimal("15.01")
                        .compareTo(new BigDecimal(recibo.get("valorDevolvido").toString())));
        assertEquals(
                0,
                new BigDecimal("15.00")
                        .compareTo(new BigDecimal(recibo.get("valorRetido").toString())));
        assertEquals(
                0, new BigDecimal("30.01").compareTo(gateway.consultarCobranca(p.id()).valor()));
        requisitar(
                "POST",
                "/reservas/online/" + id + "/cancelar",
                c.atleta().token(),
                Map.of("motivo", "Repetir"),
                200);
        assertEquals(1, gateway.reembolsos.get(p.id()).get());
    }

    @Test
    void variasHorasEmUmaReservaPreservamContratoEIdempotenciaIncluiDuracao() throws Exception {
        var c = cenario();
        var entrada = new HashMap<>(dados(c, "PIX"));
        entrada.put("quantidadeHoras", 2);
        var chave = UUID.randomUUID();
        var checkout = obj(online(c, entrada, chave, 201));
        var r = reserva(checkout);
        assertEquals(
                7200,
                Duration.between(
                                Instant.parse(r.get("inicio").toString()),
                                Instant.parse(r.get("fim").toString()))
                        .getSeconds());
        assertEquals(200, ((Number) r.get("precoTotal")).intValue());
        entrada.put("quantidadeHoras", 1);
        online(c, entrada, chave, 409);
        requisitar(
                "PUT",
                "/gestao/quadras/" + c.quadra(),
                c.gestor().token(),
                Map.of("nome", "Novo preço", "esporteId", c.esporte(), "precoHora", 200),
                200);
        var consultado =
                obj(
                        requisitar(
                                "GET",
                                "/reservas/online/" + checkout.get("id"),
                                c.atleta().token(),
                                null,
                                200));
        assertEquals(200, ((Number) reserva(consultado).get("precoTotal")).intValue());
        assertEquals(
                1,
                contar(
                        "SELECT count(*) FROM reservas.reservas WHERE id=?::uuid AND"
                            + " duracao_contratada_minutos=120 AND preco_unitario_contratado=100"
                            + " AND preco_integral_contratado=200",
                        r.get("id").toString()));
    }

    @Test
    void sessaoOnlineUsaDuracaoCadastradaEPresencialAceitaVariasHorasSemRetroagir()
            throws Exception {
        var c = cenario();
        var presencial =
                obj(
                        requisitar(
                                "POST",
                                "/gestao/arenas/" + c.arena() + "/reservas-presenciais",
                                c.gestor().token(),
                                Map.of(
                                        "quadraId",
                                        c.quadra(),
                                        "esporteId",
                                        c.esporte(),
                                        "modoInicio",
                                        "AGENDADO",
                                        "inicio",
                                        c.inicio(),
                                        "quantidadeHoras",
                                        2),
                                201));
        assertEquals(200, ((Number) reserva(presencial).get("precoTotal")).intValue());
        requisitar(
                "PUT",
                "/gestao/quadras/" + c.quadra(),
                c.gestor().token(),
                Map.of(
                        "nome",
                        "Bateria",
                        "esporteId",
                        c.esporte(),
                        "unidadeCobranca",
                        "POR_SESSAO",
                        "precoSessao",
                        45,
                        "duracaoSessaoMinutos",
                        25),
                200);
        var entrada = new HashMap<>(dados(c, "PIX"));
        entrada.put("inicio", OffsetDateTime.parse(c.inicio()).plusDays(1).toString());
        var checkout = obj(online(c, entrada, UUID.randomUUID(), 201));
        var r = reserva(checkout);
        assertEquals(
                1500,
                Duration.between(
                                Instant.parse(r.get("inicio").toString()),
                                Instant.parse(r.get("fim").toString()))
                        .getSeconds());
        assertEquals(45, ((Number) r.get("precoTotal")).intValue());
        UUID id = UUID.fromString(checkout.get("id").toString());
        gateway.alterar(id, null, "RECEIVED");
        assertEquals("CONFIRMADA", reserva(sincronizar(c, id)).get("status"));
        entrada.put("quantidadeHoras", 2);
        online(c, entrada, UUID.randomUUID(), 400);
    }

    static final class GatewaySimulado implements GatewayPagamento {
        final ConcurrentMap<String, CopyOnWriteArrayList<CobrancaProvedor>> pagamentos =
                new ConcurrentHashMap<>();
        final ConcurrentMap<UUID, String> externos = new ConcurrentHashMap<>();
        final ConcurrentMap<UUID, AtomicInteger> criacoes = new ConcurrentHashMap<>();
        final ConcurrentMap<String, AtomicInteger> reembolsos = new ConcurrentHashMap<>();
        final AtomicReference<String> falhaCriacao = new AtomicReference<>();
        final AtomicBoolean falhaReembolsoIndeterminado = new AtomicBoolean();
        final AtomicBoolean indisponivel = new AtomicBoolean();

        public boolean disponivel() {
            return !indisponivel.get();
        }

        public CheckoutProvedor criarCheckout(CheckoutReserva c) {
            criacoes.computeIfAbsent(c.id(), id -> new AtomicInteger()).incrementAndGet();
            String falha = falhaCriacao.getAndSet(null);
            if ("RECUSADA".equals(falha)) throw new FalhaProvedor(false);
            String externo = UUID.randomUUID().toString();
            externos.put(c.id(), externo);
            pagamentos.put(
                    externo,
                    new CopyOnWriteArrayList<>(
                            List.of(
                                    new CobrancaProvedor(
                                            "pay_" + UUID.randomUUID(),
                                            externo,
                                            c.id().toString(),
                                            c.reserva().precoTotal(),
                                            c.metodo(),
                                            "PENDING"))));
            if ("INDETERMINADA".equals(falha)) throw new FalhaProvedor(true);
            return new CheckoutProvedor(
                    externo,
                    "https://sandbox.asaas.com/checkoutSession/show?id=" + externo,
                    Instant.now().plusSeconds(840));
        }

        public List<CobrancaProvedor> listarCobrancas(String id) {
            return List.copyOf(pagamentos.get(id));
        }

        public CobrancaProvedor consultarCobranca(String id) {
            return pagamentos.values().stream()
                    .flatMap(List::stream)
                    .filter(p -> p.id().equals(id))
                    .findFirst()
                    .orElseThrow();
        }

        public CobrancaProvedor reembolsarIntegralmente(String id) {
            return reembolsar(id, consultarCobranca(id).valor());
        }

        public CobrancaProvedor reembolsar(String id, BigDecimal valor) {
            reembolsos.computeIfAbsent(id, p -> new AtomicInteger()).incrementAndGet();
            if (falhaReembolsoIndeterminado.getAndSet(false)) {
                alterarPorId(id, null, "REFUND_REQUESTED");
                throw new FalhaProvedor(true);
            }
            var antiga = consultarCobranca(id);
            var nova =
                    new CobrancaProvedor(
                            id,
                            antiga.checkoutExterno(),
                            antiga.referenciaExterna(),
                            antiga.valor(),
                            antiga.metodo(),
                            valor.compareTo(antiga.valor()) == 0 ? "REFUNDED" : "RECEIVED",
                            List.of(new EstornoProvedor("simulado", valor, "DONE")));
            pagamentos.get(antiga.checkoutExterno()).replaceAll(p -> p.id().equals(id) ? nova : p);
            return nova;
        }

        public void cancelarCheckout(String id) {}

        CobrancaProvedor alterar(UUID checkout, BigDecimal valor, String status) {
            return alterarPorId(
                    pagamentos.get(externos.get(checkout)).getFirst().id(), valor, status);
        }

        CobrancaProvedor alterarPorId(String id, BigDecimal valor, String status) {
            CobrancaProvedor antiga = consultarCobranca(id);
            CobrancaProvedor nova =
                    new CobrancaProvedor(
                            id,
                            antiga.checkoutExterno(),
                            antiga.referenciaExterna(),
                            valor == null ? antiga.valor() : valor,
                            antiga.metodo(),
                            status,
                            "REFUNDED".equals(status)
                                    ? List.of(
                                            new EstornoProvedor(
                                                    "simulado",
                                                    valor == null ? antiga.valor() : valor,
                                                    "DONE"))
                                    : List.of());
            pagamentos.get(antiga.checkoutExterno()).replaceAll(p -> p.id().equals(id) ? nova : p);
            return nova;
        }
    }

    record Cenario(
            Conta atleta,
            Conta gestor,
            String arena,
            String quadra,
            int esporte,
            ZoneId fuso,
            String inicio) {}

    Cenario cenario() throws Exception {
        int deslocamento = 12 - Instant.now().atOffset(ZoneOffset.UTC).getHour();
        ZoneId fuso =
                ZoneId.of(
                        deslocamento == 0
                                ? "Etc/GMT"
                                : "Etc/GMT"
                                        + (deslocamento > 0
                                                ? "-" + deslocamento
                                                : "+" + (-deslocamento)));
        return cenario(fuso);
    }

    Cenario cenario(ZoneId fuso) throws Exception {
        var atleta = atleta();
        var gestor = proprietario();
        String arena =
                (String)
                        obj(requisitar(
                                        "POST",
                                        "/gestao/arenas",
                                        gestor.token(),
                                        Map.of(
                                                "nome",
                                                prefixo,
                                                "endereco",
                                                "Endereço teste",
                                                "cidade",
                                                "Goiânia",
                                                "estado",
                                                "GO",
                                                "latitude",
                                                -16.68,
                                                "longitude",
                                                -49.25,
                                                "fusoHorario",
                                                fuso.getId()),
                                        201))
                                .get("id");
        int esporte =
                ((Number)
                                lista(requisitar("GET", "/catalogo/esportes", null, null, 200))
                                        .getFirst()
                                        .get("id"))
                        .intValue();
        String quadra =
                (String)
                        obj(requisitar(
                                        "POST",
                                        "/gestao/arenas/" + arena + "/quadras",
                                        gestor.token(),
                                        Map.of(
                                                "nome",
                                                "Quadra Sandbox",
                                                "esporteId",
                                                esporte,
                                                "precoHora",
                                                100,
                                                "coberta",
                                                true),
                                        201))
                                .get("id");
        List<Map<String, Object>> horarios = new ArrayList<>();
        for (int d = 0; d < 7; d++)
            horarios.add(Map.of("diaDaSemana", d, "horaInicio", "00:00", "horaFim", "23:59"));
        requisitar("PUT", "/gestao/quadras/" + quadra + "/horarios", gestor.token(), horarios, 200);
        requisitar(
                "POST",
                "/administracao/proprietarios/" + gestor.id() + "/aprovar",
                admin,
                null,
                204);
        requisitar("POST", "/administracao/arenas/" + arena + "/aprovar", admin, null, 204);
        String inicio =
                LocalDate.now(fuso)
                        .plusDays(2)
                        .atTime(14, 0)
                        .atZone(fuso)
                        .toOffsetDateTime()
                        .toString();
        return new Cenario(atleta, gestor, arena, quadra, esporte, fuso, inicio);
    }

    Map<String, Object> dados(Cenario c, String metodo) {
        return Map.of(
                "quadraId",
                c.quadra(),
                "esporteId",
                c.esporte(),
                "inicio",
                c.inicio(),
                "metodo",
                metodo,
                "precoTotal",
                0.01);
    }

    Resposta online(Cenario c, Object corpo, UUID chave, int esperado) throws Exception {
        var resposta =
                bruto(
                        "POST",
                        "/reservas/online",
                        c.atleta().token(),
                        corpo,
                        Map.of("Idempotency-Key", chave.toString()));
        assertEquals(esperado, resposta.status(), String.valueOf(resposta.corpo()));
        return resposta;
    }

    Map<String, Object> criar(Cenario c, String metodo) throws Exception {
        return obj(online(c, dados(c, metodo), UUID.randomUUID(), 201));
    }

    @SuppressWarnings("unchecked")
    Map<String, Object> reserva(Map<String, Object> c) {
        return (Map<String, Object>) c.get("reserva");
    }

    @SuppressWarnings("unchecked")
    List<Map<String, Object>> recebimentos(Map<String, Object> c) {
        return (List<Map<String, Object>>) c.get("recebimentos");
    }

    Map<String, Object> sincronizar(Cenario c, UUID id) throws Exception {
        return obj(
                requisitar(
                        "POST",
                        "/reservas/online/" + id + "/sincronizar",
                        c.atleta().token(),
                        null,
                        200));
    }

    void sql(String comando, Object... args) throws Exception {
        try (var conexao = dados.getConnection();
                var stmt = conexao.prepareStatement(comando)) {
            for (int i = 0; i < args.length; i++) stmt.setObject(i + 1, args[i]);
            stmt.executeUpdate();
        }
    }

    @Test
    void pixCobraIntegralMantemRetencaoEConfirmaSomenteDepoisDaVerificacao() throws Exception {
        var c = cenario();
        var checkout = criar(c, "PIX");
        UUID id = UUID.fromString((String) checkout.get("id"));
        String reservaId = (String) reserva(checkout).get("id");
        assertEquals("ASAAS_SANDBOX", checkout.get("ambiente"));
        assertEquals("PAGAMENTO_PENDENTE", reserva(checkout).get("status"));
        assertEquals(100, ((Number) reserva(checkout).get("precoTotal")).intValue());
        assertTrue(
                Duration.between(Instant.now(), Instant.parse((String) checkout.get("expiraEm")))
                                .compareTo(Duration.ofMinutes(15))
                        <= 0);
        assertEquals(
                1,
                contar(
                        "SELECT count(*) FROM reservas.reservas WHERE id=?::uuid AND"
                                + " percentual_pagamento_contratado=100 AND"
                                + " regra_pagamento='INTEGRAL_V1'",
                        reservaId));
        assertEquals(
                1,
                contar(
                        "SELECT count(*) FROM reservas.ocupacoes_quadra WHERE reserva_id=?::uuid",
                        reservaId));
        assertEquals("PAGAMENTO_PENDENTE", reserva(sincronizar(c, id)).get("status"));
        gateway.alterar(id, null, "RECEIVED");
        var confirmada = sincronizar(c, id);
        assertEquals("CONFIRMADA", reserva(confirmada).get("status"));
        assertEquals("PAGO", recebimentos(confirmada).getFirst().get("situacao"));
        assertNotNull(reserva(confirmada).get("confirmadaEm"));
        sincronizar(c, id);
        assertEquals(
                1,
                contar(
                        "SELECT count(*) FROM financeiro.recebimentos_online WHERE"
                                + " checkout_id=?::uuid",
                        id.toString()));
        assertEquals(1, gateway.criacoes.get(id).get());
        requisitar("GET", "/reservas/online/" + id, atleta().token(), null, 404);
    }

    @Test
    void cartaoApenasAutorizadoNaoConfirmaMasConfirmadoConfirma() throws Exception {
        var c = cenario();
        UUID id = UUID.fromString((String) criar(c, "CARTAO_CREDITO").get("id"));
        gateway.alterar(id, null, "AUTHORIZED");
        assertEquals("PAGAMENTO_PENDENTE", reserva(sincronizar(c, id)).get("status"));
        gateway.alterar(id, null, "CONFIRMED");
        assertEquals("CONFIRMADA", reserva(sincronizar(c, id)).get("status"));
    }

    @Test
    void repetirChaveNaoDuplicaCobrancaNemRenovaPrazo() throws Exception {
        var c = cenario();
        UUID chave = UUID.randomUUID();
        var a = obj(online(c, dados(c, "PIX"), chave, 201));
        var b = obj(online(c, dados(c, "PIX"), chave, 201));
        assertEquals(a.get("id"), b.get("id"));
        assertEquals(a.get("expiraEm"), b.get("expiraEm"));
        assertEquals(1, gateway.criacoes.get(UUID.fromString((String) a.get("id"))).get());
        online(c, dados(c, "CARTAO_CREDITO"), chave, 409);
        requisitar("POST", "/reservas/online", c.atleta().token(), dados(c, "PIX"), 400);
        var semPerfil =
                bruto(
                        "POST",
                        "/reservas/online",
                        c.gestor().token(),
                        dados(c, "PIX"),
                        Map.of("Idempotency-Key", UUID.randomUUID().toString()));
        assertEquals(403, semPerfil.status());
    }

    @Test
    void onlineEPresencialConcorrentesNaoSobrepoem() throws Exception {
        var c = cenario();
        var manual =
                Map.of(
                        "quadraId",
                        c.quadra(),
                        "esporteId",
                        c.esporte(),
                        "modoInicio",
                        "AGENDADO",
                        "inicio",
                        c.inicio());
        try (var executor = Executors.newFixedThreadPool(2)) {
            var f1 =
                    executor.submit(() ->
                            bruto(
                                    "POST",
                                    "/reservas/online",
                                    c.atleta().token(),
                                    dados(c, "PIX"),
                                    Map.of("Idempotency-Key", UUID.randomUUID().toString())));
            var f2 =
                    executor.submit(() ->
                            bruto(
                                    "POST",
                                    "/gestao/arenas/" + c.arena() + "/reservas-presenciais",
                                    c.gestor().token(),
                                    manual));
            assertEquals(
                    List.of(201, 409),
                    java.util.stream.Stream.of(
                                    f1.get(20, TimeUnit.SECONDS).status(),
                                    f2.get(20, TimeUnit.SECONDS).status())
                            .sorted()
                            .toList());
        }
        assertEquals(
                1,
                contar(
                        "SELECT count(*) FROM reservas.ocupacoes_quadra WHERE quadra_id=?::uuid",
                        c.quadra()));
    }

    @Test
    void pagamentoTardioNaoReabreReservaEReembolsaIntegralmenteUmaVez() throws Exception {
        var c = cenario();
        var checkout = criar(c, "PIX");
        UUID id = UUID.fromString((String) checkout.get("id"));
        String reservaId = (String) reserva(checkout).get("id");
        sql(
                "UPDATE reservas.reservas SET expira_em=now()-interval '1 second' WHERE id=?::uuid",
                reservaId);
        expirar.expirarLegado();
        var p = gateway.alterar(id, null, "RECEIVED");
        var resultado = sincronizar(c, id);
        assertEquals("EXPIRADA", reserva(resultado).get("status"));
        assertEquals("REEMBOLSADO", recebimentos(resultado).getFirst().get("situacao"));
        assertEquals(100, ((Number) recebimentos(resultado).getFirst().get("valor")).intValue());
        assertEquals(
                0,
                contar(
                        "SELECT count(*) FROM reservas.ocupacoes_quadra WHERE reserva_id=?::uuid",
                        reservaId));
        sincronizar(c, id);
        assertEquals(1, gateway.reembolsos.get(p.id()).get());
        assertEquals(
                1, contar("SELECT count(*) FROM reservas.reservas WHERE id=?::uuid", reservaId));
    }

    @Test
    void valorParcialNaoConfirmaEDevolveTudoQueFoiRecebido() throws Exception {
        var c = cenario();
        UUID id = UUID.fromString((String) criar(c, "PIX").get("id"));
        gateway.alterar(id, new BigDecimal("50"), "RECEIVED");
        var r = sincronizar(c, id);
        assertEquals("EXPIRADA", reserva(r).get("status"));
        assertEquals("REEMBOLSADO", recebimentos(r).getFirst().get("situacao"));
        assertEquals(50, ((Number) recebimentos(r).getFirst().get("valor")).intValue());
    }

    @Test
    void criacaoRecusadaLiberaHorarioMasTimeoutNaoGeraNovaTentativaDeCobranca() throws Exception {
        var c = cenario();
        gateway.falhaCriacao.set("RECUSADA");
        var recusado = criar(c, "PIX");
        assertEquals("EXPIRADA", reserva(recusado).get("status"));
        UUID chave = UUID.randomUUID();
        gateway.falhaCriacao.set("INDETERMINADA");
        var incerto = obj(online(c, dados(c, "PIX"), chave, 201));
        UUID id = UUID.fromString((String) incerto.get("id"));
        assertEquals("CRIACAO_INDETERMINADA", incerto.get("estado"));
        online(c, dados(c, "PIX"), chave, 201);
        assertEquals(1, gateway.criacoes.get(id).get());
        gateway.alterar(id, null, "RECEIVED");
        var evento =
                Map.of(
                        "id",
                        "evt_" + UUID.randomUUID(),
                        "event",
                        "CHECKOUT_PAID",
                        "checkout",
                        Map.of("id", gateway.externos.get(id), "externalReference", id.toString()));
        var resposta =
                bruto("POST", "/webhooks/asaas", null, evento, Map.of("asaas-access-token", TOKEN));
        assertEquals(200, resposta.status());
        processamento.executarPendencias();
        assertEquals(
                "CONFIRMADA",
                reserva(
                                obj(
                                        requisitar(
                                                "GET",
                                                "/reservas/online/" + id,
                                                c.atleta().token(),
                                                null,
                                                200)))
                        .get("status"));
    }

    @Test
    void notificacaoExigeTokenPersistenciaEDeduplicacaoSemConfiarNoStatusDoPayload()
            throws Exception {
        var c = cenario();
        UUID id = UUID.fromString((String) criar(c, "PIX").get("id"));
        String eventoId = "evt_" + UUID.randomUUID();
        var evento =
                Map.of(
                        "id",
                        eventoId,
                        "event",
                        "CHECKOUT_PAID",
                        "checkout",
                        Map.of("id", gateway.externos.get(id), "status", "PAID"));
        requisitar("POST", "/webhooks/asaas", c.atleta().token(), evento, 403);
        assertEquals(
                403,
                bruto(
                                "POST",
                                "/webhooks/asaas",
                                null,
                                evento,
                                Map.of("asaas-access-token", "errado"))
                        .status());
        assertEquals(
                200,
                bruto("POST", "/webhooks/asaas", null, evento, Map.of("asaas-access-token", TOKEN))
                        .status());
        assertEquals(
                200,
                bruto("POST", "/webhooks/asaas", null, evento, Map.of("asaas-access-token", TOKEN))
                        .status());
        assertEquals(
                1, contar("SELECT count(*) FROM financeiro.eventos_asaas WHERE id=?", eventoId));
        processamento.executarPendencias();
        assertEquals(
                "PAGAMENTO_PENDENTE",
                reserva(
                                obj(
                                        requisitar(
                                                "GET",
                                                "/reservas/online/" + id,
                                                c.atleta().token(),
                                                null,
                                                200)))
                        .get("status"));
        gateway.alterar(id, null, "RECEIVED");
        sincronizar(c, id);
        sincronizar(c, id);
        assertEquals(
                1,
                contar(
                        "SELECT count(*) FROM financeiro.eventos_pagamento WHERE"
                                + " checkout_id=?::uuid AND tipo='PAGAMENTO_CONFIRMADO'",
                        id.toString()));
    }

    @Test
    void cancelarDentroDaJanelaLiberaHorarioEDevolveIntegralmente() throws Exception {
        var c = cenario();
        UUID id = UUID.fromString((String) criar(c, "PIX").get("id"));
        var p = gateway.alterar(id, null, "RECEIVED");
        sincronizar(c, id);
        var cancelada =
                obj(
                        requisitar(
                                "POST",
                                "/reservas/online/" + id + "/cancelar",
                                c.atleta().token(),
                                Map.of("motivo", "Não poderei jogar"),
                                200));
        assertEquals("CANCELADA_PELO_ATLETA", reserva(cancelada).get("status"));
        assertEquals("REEMBOLSADO", recebimentos(cancelada).getFirst().get("situacao"));
        requisitar(
                "POST",
                "/reservas/online/" + id + "/cancelar",
                c.atleta().token(),
                Map.of("motivo", "Repetido"),
                200);
        assertEquals(1, gateway.reembolsos.get(p.id()).get());
    }

    @Test
    void reembolsoIndeterminadoConsultaEstadoAntesDeQualquerReenvio() throws Exception {
        var c = cenario();
        UUID id = UUID.fromString((String) criar(c, "PIX").get("id"));
        var p = gateway.alterar(id, null, "RECEIVED");
        sincronizar(c, id);
        gateway.falhaReembolsoIndeterminado.set(true);
        var cancelada =
                obj(
                        requisitar(
                                "POST",
                                "/reservas/online/" + id + "/cancelar",
                                c.atleta().token(),
                                Map.of("motivo", "Cancelar"),
                                200));
        assertEquals("REEMBOLSO_INDETERMINADO", recebimentos(cancelada).getFirst().get("situacao"));
        gateway.alterarPorId(p.id(), null, "REFUNDED");
        var estado = sincronizar(c, id);
        assertEquals("REEMBOLSADO", recebimentos(estado).getFirst().get("situacao"));
        assertEquals(1, gateway.reembolsos.get(p.id()).get());
    }

    @Test
    void antecedenciaDaArenaAplicadaAoCheckout() throws Exception {
        var c = cenario();
        var entrada = new HashMap<String, Object>(dados(c, "PIX"));
        entrada.put(
                "inicio",
                ZonedDateTime.now(c.fuso())
                        .plusMinutes(20)
                        .withSecond(0)
                        .withNano(0)
                        .toOffsetDateTime()
                        .toString());
        online(c, entrada, UUID.randomUUID(), 400);
        requisitar(
                "PUT",
                "/gestao/arenas/" + c.arena() + "/configuracao-reservas",
                c.gestor().token(),
                Map.of("antecedenciaMinutos", 15),
                200);
        online(c, entrada, UUID.randomUUID(), 201);
    }

    @Test
    void confirmacaoDiretaSemRecebimentoValidadoEProibida() throws Exception {
        var c = cenario();
        var checkout = criar(c, "PIX");
        String reservaId = (String) reserva(checkout).get("id");
        var erro =
                assertThrows(
                        java.sql.SQLException.class,
                        () ->
                                sql(
                                        "UPDATE reservas.reservas SET status='CONFIRMADA' WHERE"
                                                + " id=?::uuid",
                                        reservaId));
        assertEquals("23514", erro.getSQLState());
    }

    @Test
    void referenciaDeOutraReservaNaoConfirma() throws Exception {
        var c = cenario();
        UUID id = UUID.fromString((String) criar(c, "PIX").get("id"));
        String externo = gateway.externos.get(id);
        var antiga = gateway.pagamentos.get(externo).getFirst();
        gateway.pagamentos
                .get(externo)
                .set(
                        0,
                        new CobrancaProvedor(
                                antiga.id(),
                                externo,
                                UUID.randomUUID().toString(),
                                antiga.valor(),
                                antiga.metodo(),
                                "RECEIVED"));
        requisitar(
                "POST", "/reservas/online/" + id + "/sincronizar", c.atleta().token(), null, 409);
        assertEquals(
                0,
                contar(
                        "SELECT count(*) FROM financeiro.recebimentos_online WHERE"
                                + " checkout_id=?::uuid",
                        id.toString()));
    }

    @Test
    void cancelarRetencaoSemPagamentoNaoGeraEstornoFicticio() throws Exception {
        var c = cenario();
        UUID id = UUID.fromString((String) criar(c, "PIX").get("id"));
        var cancelada =
                obj(
                        requisitar(
                                "POST",
                                "/reservas/online/" + id + "/cancelar",
                                c.atleta().token(),
                                Map.of("motivo", "Mudei de horário"),
                                200));
        assertEquals("CANCELADA_PELO_ATLETA", reserva(cancelada).get("status"));
        assertTrue(recebimentos(cancelada).isEmpty());
    }

    @Test
    void cobrancaDuplicadaEDevolvidaSemConfirmarDuasVezes() throws Exception {
        var c = cenario();
        UUID id = UUID.fromString((String) criar(c, "PIX").get("id"));
        var primeira = gateway.alterar(id, null, "RECEIVED");
        var extra =
                new CobrancaProvedor(
                        "pay_" + UUID.randomUUID(),
                        primeira.checkoutExterno(),
                        id.toString(),
                        primeira.valor(),
                        primeira.metodo(),
                        "RECEIVED");
        gateway.pagamentos.get(primeira.checkoutExterno()).add(extra);
        var resultado = sincronizar(c, id);
        assertEquals("CONFIRMADA", reserva(resultado).get("status"));
        assertEquals(
                1,
                contar(
                        "SELECT count(*) FROM financeiro.recebimentos_online WHERE"
                                + " checkout_id=?::uuid AND confirmou_reserva",
                        id.toString()));
        assertEquals(1, gateway.reembolsos.get(extra.id()).get());
        assertFalse(gateway.reembolsos.containsKey(primeira.id()));
    }
}
