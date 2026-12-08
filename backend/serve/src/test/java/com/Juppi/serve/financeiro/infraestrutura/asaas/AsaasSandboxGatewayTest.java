package com.Juppi.serve.financeiro.infraestrutura.asaas;

import static org.junit.jupiter.api.Assertions.*;

import com.Juppi.serve.financeiro.dominio.*;
import com.Juppi.serve.reservas.dominio.*;
import com.sun.net.httpserver.HttpServer;

import org.junit.jupiter.api.*;

import tools.jackson.databind.json.JsonMapper;

import java.math.BigDecimal;
import java.net.*;
import java.net.http.HttpClient;
import java.nio.charset.StandardCharsets;
import java.time.*;
import java.util.*;
import java.util.concurrent.atomic.AtomicReference;

class AsaasSandboxGatewayTest {
    HttpServer servidor;
    final JsonMapper json = JsonMapper.builder().findAndAddModules().build();
    final Clock relogio = Clock.fixed(Instant.parse("2026-11-04T12:00:00Z"), ZoneOffset.UTC);
    final String chave = "chave-ficticia-de-contrato";
    final AtomicReference<String> pedido = new AtomicReference<>();
    final AtomicReference<String> query = new AtomicReference<>();
    final AtomicReference<String> token = new AtomicReference<>();
    String resposta;
    int status;
    AsaasSandboxGateway gateway;

    @BeforeEach
    void iniciar() throws Exception {
        servidor = HttpServer.create(new InetSocketAddress(InetAddress.getLoopbackAddress(), 0), 0);
        servidor.createContext(
                "/v3/",
                exchange -> {
                    pedido.set(
                            new String(
                                    exchange.getRequestBody().readAllBytes(),
                                    StandardCharsets.UTF_8));
                    query.set(exchange.getRequestURI().toString());
                    token.set(exchange.getRequestHeaders().getFirst("access_token"));
                    byte[] corpo = resposta.getBytes(StandardCharsets.UTF_8);
                    exchange.getResponseHeaders().set("Content-Type", "application/json");
                    exchange.sendResponseHeaders(status, corpo.length);
                    exchange.getResponseBody().write(corpo);
                    exchange.close();
                });
        servidor.start();
        status = 200;
        resposta = "{\"id\":\"checkout_teste_123\"}";
        gateway =
                new AsaasSandboxGateway(
                        HttpClient.newHttpClient(),
                        URI.create("http://localhost:" + servidor.getAddress().getPort() + "/v3/"),
                        true,
                        chave,
                        "http://localhost:5173",
                        json,
                        relogio);
    }

    @AfterEach
    void parar() {
        servidor.stop(0);
    }

    CheckoutReserva checkout(MetodoPagamentoOnline metodo) {
        return checkout(metodo, "Arena", "Quadra");
    }

    CheckoutReserva checkout(MetodoPagamentoOnline metodo, String nomeArena, String nomeQuadra) {
        UUID id = UUID.randomUUID(), atleta = UUID.randomUUID();
        Instant agora = relogio.instant();
        var r =
                new Reserva(
                        UUID.randomUUID(),
                        UUID.randomUUID(),
                        atleta,
                        UUID.randomUUID(),
                        nomeArena,
                        nomeQuadra,
                        1,
                        agora.plusSeconds(86400),
                        agora.plusSeconds(90000),
                        "America/Sao_Paulo",
                        StatusReserva.PAGAMENTO_PENDENTE,
                        ModalidadeReserva.ONLINE,
                        new BigDecimal("150.50"),
                        agora,
                        null,
                        null);
        return new CheckoutReserva(
                id,
                r,
                UUID.randomUUID(),
                metodo,
                EstadoCheckout.CRIANDO,
                agora.plusSeconds(900),
                null,
                null,
                agora);
    }

    @Test
    void criaPixIntegralComReferenciaEValidadeSemDadosDeCartao() {
        var c = checkout(MetodoPagamentoOnline.PIX);
        var externo = gateway.criarCheckout(c);
        var body = json.readTree(pedido.get());
        assertEquals("PIX", body.path("billingTypes").get(0).asString());
        assertEquals("DETACHED", body.path("chargeTypes").get(0).asString());
        assertEquals(14, body.path("minutesToExpire").asInt());
        assertEquals(c.id().toString(), body.path("externalReference").asString());
        assertEquals(
                0,
                new BigDecimal("150.50")
                        .compareTo(body.path("items").get(0).path("value").decimalValue()));
        assertEquals(1, body.path("items").get(0).path("quantity").asInt());
        assertEquals(chave, token.get());
        assertFalse(pedido.get().contains("creditCard"));
        assertFalse(pedido.get().contains("customerData"));
        assertTrue(externo.url().startsWith("https://sandbox.asaas.com/"));
    }

    @Test
    void cartaoUsaCobrancaAvulsaSemParcelamento() {
        gateway.criarCheckout(checkout(MetodoPagamentoOnline.CARTAO_CREDITO));
        var body = json.readTree(pedido.get());
        assertEquals("CREDIT_CARD", body.path("billingTypes").get(0).asString());
        assertEquals("DETACHED", body.path("chargeTypes").get(0).asString());
        assertFalse(body.has("installment"));
    }

    @Test
    void itemCurtoEFixoNaoEnviaNomesDoCatalogoNoPixOuCartao() {
        var nomes =
                List.of(
                        List.of("Alpha Sports Arena", "Quadra de areia 1 - DEMO"),
                        List.of("Á".repeat(100), "Ç".repeat(50)));
        for (var metodo : MetodoPagamentoOnline.values()) {
            for (var par : nomes) {
                var c = checkout(metodo, par.get(0), par.get(1));
                gateway.criarCheckout(c);
                var corpo = json.readTree(pedido.get());
                var item = corpo.path("items").get(0);
                assertEquals("Reserva Juppi", item.path("name").asString());
                assertTrue(item.path("name").asString().length() <= 30);
                assertEquals("Locação de espaço esportivo", item.path("description").asString());
                assertFalse(pedido.get().contains(par.get(0)));
                assertFalse(pedido.get().contains(par.get(1)));
                assertEquals(c.id().toString(), corpo.path("externalReference").asString());
                assertEquals(1, item.path("quantity").asInt());
                assertEquals(
                        0, c.reserva().precoTotal().compareTo(item.path("value").decimalValue()));
            }
        }
    }

    @Test
    void consultaUsaFiltroDeCheckoutEValorBruto() {
        resposta =
                "{\"hasMore\":false,\"data\":[{\"id\":\"pay_teste\",\"value\":150.50,\"netValue\":145.00,\"billingType\":\"PIX\",\"status\":\"RECEIVED\",\"checkoutSession\":\"checkout_teste\"}]}";
        var p = gateway.listarCobrancas("checkout_teste").getFirst();
        assertEquals(0, new BigDecimal("150.50").compareTo(p.valor()));
        assertTrue(p.paga());
        assertTrue(query.get().contains("checkoutSession=checkout_teste"));
        assertEquals("", pedido.get());
    }

    @Test
    void rejeicaoDefinitivaEErroIncertoSaoDistintos() {
        status = 400;
        resposta = "{\"errors\":[{\"description\":\"texto que não deve sair do adaptador\"}]}";
        var rejeitada =
                assertThrows(
                        FalhaProvedor.class,
                        () -> gateway.criarCheckout(checkout(MetodoPagamentoOnline.PIX)));
        assertFalse(rejeitada.resultadoIndeterminado());
        assertFalse(rejeitada.getMessage().contains("description"));
        status = 500;
        assertTrue(
                assertThrows(
                                FalhaProvedor.class,
                                () -> gateway.criarCheckout(checkout(MetodoPagamentoOnline.PIX)))
                        .resultadoIndeterminado());
    }

    @Test
    void estornoSolicitaValorIntegralSemPercentualOuTaxa() {
        resposta =
                "{\"id\":\"pay_teste\",\"value\":150.50,\"billingType\":\"PIX\",\"status\":\"REFUNDED\"}";
        assertTrue(gateway.reembolsarIntegralmente("pay_teste").reembolsada());
        assertEquals("/v3/payments/pay_teste/refund", query.get());
        assertEquals("{}", pedido.get());
    }

    @Test
    void identificadorNaoPodeMudarHostOuCaminho() {
        assertThrows(FalhaProvedor.class, () -> gateway.consultarCobranca("../payments"));
    }

    @Test
    void estornoParcialEnviaValorEConciliaSomenteDoneSemAlterarBruto() {
        resposta =
                """
                {"id":"pay_teste","value":30.01,"billingType":"PIX","status":"RECEIVED",
                 "refunds":[{"value":15.01,"status":"DONE"},{"value":2,"status":"CANCELLED"},{"value":1,"status":"PENDING"}]}
                """;
        var p = gateway.reembolsar("pay_teste", new BigDecimal("15.01"));
        assertEquals(
                0,
                new BigDecimal("15.01")
                        .compareTo(json.readTree(pedido.get()).path("value").decimalValue()));
        assertEquals(0, new BigDecimal("30.01").compareTo(p.valor()));
        assertEquals(0, new BigDecimal("15.01").compareTo(p.valorDevolvido()));
        assertTrue(p.reembolsoEmAndamento());
        assertEquals(3, p.estornos().size());
    }
}
