package com.Juppi.serve.integracao;

import static org.junit.jupiter.api.Assertions.*;

import com.Juppi.serve.financeiro.aplicacao.ProcessarPagamentos;
import com.Juppi.serve.reservas.aplicacao.GerenciarTratamentoReservas;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;

import java.time.*;
import java.util.*;
import java.util.concurrent.*;

@SpringBootTest(
        webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT,
        properties = {
            "spring.config.name=application-integration", "juppi.admin.inicializar=false",
            "juppi.pagamentos.habilitado=true", "juppi.pagamentos.intervalo-ms=60000000",
            "juppi.pagamentos.asaas.webhook-token=token-apenas-de-teste-sem-valor-real-123456"
        })
@Import(PagamentosOnlineIntegrationTest.Simulacao.class)
class TratamentoReservasIntegrationTest extends SuporteApiIntegration {
    @Autowired PagamentosOnlineIntegrationTest.GatewaySimulado gateway;
    @Autowired ProcessarPagamentos pagamentos;
    @Autowired GerenciarTratamentoReservas tratamentos;

    record Cenario(
            Conta atleta,
            Conta gestor,
            String arena,
            String quadra,
            int esporte,
            ZoneId fuso,
            String inicio) {}

    record Paga(Cenario c, UUID checkout, String reserva) {}

    Cenario cenario() throws Exception {
        var atleta = atleta();
        var gestor = proprietario();
        int deslocamento = 12 - Instant.now().atOffset(ZoneOffset.UTC).getHour();
        var fuso =
                ZoneId.of(
                        deslocamento == 0
                                ? "Etc/GMT"
                                : "Etc/GMT"
                                        + (deslocamento > 0
                                                ? "-" + deslocamento
                                                : "+" + (-deslocamento)));
        String arena =
                obj(requisitar(
                                "POST",
                                "/gestao/arenas",
                                gestor.token(),
                                Map.of(
                                        "nome",
                                        prefixo,
                                        "endereco",
                                        "Rua de teste",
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
                        .get("id")
                        .toString();
        int esporte =
                ((Number)
                                lista(requisitar("GET", "/catalogo/esportes", null, null, 200))
                                        .getFirst()
                                        .get("id"))
                        .intValue();
        String quadra = novaQuadra(gestor, arena, esporte, 100);
        requisitar(
                "POST",
                "/administracao/proprietarios/" + gestor.id() + "/aprovar",
                admin,
                null,
                204);
        requisitar("POST", "/administracao/arenas/" + arena + "/aprovar", admin, null, 204);
        return new Cenario(
                atleta,
                gestor,
                arena,
                quadra,
                esporte,
                fuso,
                LocalDate.now(fuso)
                        .plusDays(2)
                        .atTime(14, 0)
                        .atZone(fuso)
                        .toOffsetDateTime()
                        .toString());
    }

    String novaQuadra(Conta gestor, String arena, int esporte, int preco) throws Exception {
        String id =
                obj(requisitar(
                                "POST",
                                "/gestao/arenas/" + arena + "/quadras",
                                gestor.token(),
                                Map.of(
                                        "nome",
                                        "Espaço " + UUID.randomUUID(),
                                        "esporteId",
                                        esporte,
                                        "precoHora",
                                        preco),
                                201))
                        .get("id")
                        .toString();
        var horarios = new ArrayList<Map<String, Object>>();
        for (int dia = 0; dia < 7; dia++)
            horarios.add(Map.of("diaDaSemana", dia, "horaInicio", "00:00", "horaFim", "23:59"));
        requisitar("PUT", "/gestao/quadras/" + id + "/horarios", gestor.token(), horarios, 200);
        return id;
    }

    Map<String, Object> entrada(Cenario c, String inicio, String beneficio) {
        var d = new HashMap<String, Object>();
        d.put("quadraId", c.quadra());
        d.put("esporteId", c.esporte());
        d.put("inicio", inicio);
        if (beneficio != null) d.put("beneficioId", beneficio);
        return d;
    }

    Resposta criar(Cenario c, Object entrada) throws Exception {
        return bruto(
                "POST",
                "/reservas/online",
                c.atleta().token(),
                entrada,
                Map.of("Idempotency-Key", UUID.randomUUID().toString()));
    }

    Paga paga(boolean perto) throws Exception {
        var c = cenario();
        String inicio =
                perto
                        ? ZonedDateTime.now(c.fuso())
                                .plusHours(2)
                                .withSecond(0)
                                .withNano(0)
                                .toOffsetDateTime()
                                .toString()
                        : c.inicio();
        var d = entrada(c, inicio, null);
        d.put("metodo", "PIX");
        var resposta = criar(c, d);
        assertEquals(201, resposta.status(), resposta.toString());
        var checkout = obj(resposta);
        UUID id = UUID.fromString(checkout.get("id").toString());
        gateway.alterar(id, null, "RECEIVED");
        requisitar(
                "POST", "/reservas/online/" + id + "/sincronizar", c.atleta().token(), null, 200);
        return new Paga(c, id, reserva(checkout).get("id").toString());
    }

    @SuppressWarnings("unchecked")
    Map<String, Object> reserva(Map<String, Object> checkout) {
        return (Map<String, Object>) checkout.get("reserva");
    }

    Map<String, Object> cancelar(Paga p, Integer percentual, Integer semanas) throws Exception {
        var d = new HashMap<String, Object>();
        d.put("motivo", "Indisponibilidade da arena");
        if (percentual != null) d.put("percentualBeneficio", percentual);
        if (semanas != null) d.put("validadeSemanas", semanas);
        return obj(
                requisitar(
                        "POST",
                        "/gestao/reservas/" + p.reserva() + "/cancelar-online",
                        p.c().gestor().token(),
                        d,
                        200));
    }

    List<Map<String, Object>> beneficios(Cenario c) throws Exception {
        return lista(requisitar("GET", "/usuarios/eu/beneficios", c.atleta().token(), null, 200));
    }

    void sql(String texto, Object... parametros) throws Exception {
        try (var conexao = dados.getConnection();
                var instrucao = conexao.prepareStatement(texto)) {
            for (int i = 0; i < parametros.length; i++) instrucao.setObject(i + 1, parametros[i]);
            instrucao.executeUpdate();
        }
    }

    void prepararTempoPassado(String texto, String id) throws Exception {
        // Preparação exclusiva do banco juppi_test_*: simula passagem do tempo sem esperar dias.
        try (var conexao = dados.getConnection()) {
            assertTrue(conexao.getCatalog().startsWith("juppi_test_"));
            conexao.setAutoCommit(false);
            try (var comando = conexao.createStatement();
                    var atualizacao = conexao.prepareStatement(texto)) {
                comando.execute("SET LOCAL session_replication_role='replica'");
                atualizacao.setObject(1, UUID.fromString(id));
                atualizacao.executeUpdate();
                conexao.commit();
            } catch (Exception e) {
                conexao.rollback();
                throw e;
            }
        }
    }

    @Test
    void arenaCancelaLiberaIntervaloEAtletaEscolheReembolsoIntegral() throws Exception {
        var p = paga(false);
        var c = p.c();
        var cancelamento = cancelar(p, null, null);
        assertEquals("AGUARDANDO", cancelamento.get("decisao"));
        assertEquals(
                Duration.ofDays(7),
                Duration.between(
                        Instant.parse(cancelamento.get("canceladaEm").toString()),
                        Instant.parse(cancelamento.get("prazoEscolha").toString())));
        assertEquals(
                0,
                contar(
                        "SELECT count(*) FROM reservas.ocupacoes_quadra WHERE reserva_id=?::uuid",
                        p.reserva()));
        assertTrue(beneficios(c).isEmpty());
        var estranho = atleta();
        requisitar(
                "GET",
                "/reservas/" + p.reserva() + "/cancelamento-arena",
                estranho.token(),
                null,
                404);
        requisitar("DELETE", "/gestao/quadras/" + c.quadra(), c.gestor().token(), null, 409);
        requisitar(
                "POST",
                "/reservas/" + p.reserva() + "/cancelamento-arena/reembolso",
                c.atleta().token(),
                null,
                200);
        pagamentos.executarPendencias();
        assertEquals(
                1,
                contar(
                        "SELECT count(*) FROM financeiro.recebimentos_online WHERE checkout_id=?::uuid AND valor_reembolso=100 AND valor_devolvido=100 AND situacao='REEMBOLSADO'",
                        p.checkout().toString()));
        requisitar(
                "POST",
                "/reservas/" + p.reserva() + "/cancelamento-arena/reembolso",
                c.atleta().token(),
                null,
                200);
        requisitar(
                "POST", "/gestao/quadras/" + c.quadra() + "/pausar", c.gestor().token(), null, 204);
    }

    @Test
    void remarcacaoMudaDeEspacoPreservaPrecoEImpedeReembolsoDaMesmaOrigem() throws Exception {
        var p = paga(false);
        var c = p.c();
        cancelar(p, null, null);
        String destino = novaQuadra(c.gestor(), c.arena(), c.esporte(), 200);
        var d =
                Map.of(
                        "quadraId",
                        destino,
                        "inicio",
                        OffsetDateTime.parse(c.inicio()).plusDays(1).toString());
        var remarcada =
                obj(
                        requisitar(
                                "POST",
                                "/reservas/" + p.reserva() + "/cancelamento-arena/remarcar",
                                c.atleta().token(),
                                d,
                                200));
        assertEquals("CONFIRMADA", reserva(remarcada).get("status"));
        assertEquals("CREDITO_REMARCACAO", remarcada.get("ambiente"));
        assertEquals(100, ((Number) reserva(remarcada).get("precoTotal")).intValue());
        assertNull(remarcada.get("urlPagamento"));
        assertFalse(gateway.externos.containsKey(UUID.fromString(remarcada.get("id").toString())));
        assertEquals(
                remarcada.get("id"),
                obj(requisitar(
                                "POST",
                                "/reservas/" + p.reserva() + "/cancelamento-arena/remarcar",
                                c.atleta().token(),
                                d,
                                200))
                        .get("id"));
        requisitar(
                "POST",
                "/reservas/" + p.reserva() + "/cancelamento-arena/reembolso",
                c.atleta().token(),
                null,
                409);
        // Cancelar a remarcação devolve pelo recebimento original, sem criar cobrança nova.
        requisitar(
                "POST",
                "/reservas/online/" + remarcada.get("id") + "/cancelar",
                c.atleta().token(),
                Map.of("motivo", "Não poderei jogar"),
                200);
        assertEquals(
                1,
                contar(
                        "SELECT count(*) FROM financeiro.recebimentos_online WHERE checkout_id=?::uuid AND valor_devolvido=100",
                        p.checkout().toString()));
    }

    @Test
    void beneficioIntegralConfirmaSemProvedorEPermaneceConsumidoSeAtletaCancelar()
            throws Exception {
        var p = paga(true);
        var c = p.c();
        cancelar(p, 100, null);
        var beneficio = beneficios(c).getFirst();
        String id = beneficio.get("id").toString();
        assertEquals(
                28,
                Duration.between(
                                Instant.parse(beneficio.get("concedidoEm").toString()),
                                Instant.parse(beneficio.get("expiraEm").toString()))
                        .toDays());
        gateway.indisponivel.set(true);
        try {
            var resposta = criar(c, entrada(c, c.inicio(), id));
            assertEquals(201, resposta.status(), resposta.toString());
            var checkout = obj(resposta);
            assertEquals("CONFIRMADA", reserva(checkout).get("status"));
            assertEquals(0, ((Number) reserva(checkout).get("precoTotal")).intValue());
            assertEquals("BENEFICIO", checkout.get("ambiente"));
            assertNull(checkout.get("urlPagamento"));
            assertEquals(
                    reserva(checkout).get("id"),
                    beneficios(c).getFirst().get("reservaConsumidaId"));
            assertEquals(
                    409,
                    criar(
                                    c,
                                    entrada(
                                            c,
                                            OffsetDateTime.parse(c.inicio()).plusDays(1).toString(),
                                            id))
                            .status());
            requisitar(
                    "POST",
                    "/reservas/online/" + checkout.get("id") + "/cancelar",
                    c.atleta().token(),
                    Map.of("motivo", "Cancelar"),
                    200);
            assertEquals(
                    reserva(checkout).get("id"),
                    beneficios(c).getFirst().get("reservaConsumidaId"));
            assertEquals(
                    0,
                    contar(
                            "SELECT count(*) FROM financeiro.recebimentos_online WHERE checkout_id=?::uuid",
                            checkout.get("id").toString()));
        } finally {
            gateway.indisponivel.set(false);
        }
    }

    @Test
    void descontoIncideNoNovoPrecoERestauracaoPreservaValidadeOriginal() throws Exception {
        var p = paga(true);
        var c = p.c();
        cancelar(p, 25, 1);
        var original = beneficios(c).getFirst();
        String id = original.get("id").toString();
        requisitar(
                "PUT",
                "/gestao/quadras/" + c.quadra(),
                c.gestor().token(),
                Map.of("nome", "Novo preço", "esporteId", c.esporte(), "precoHora", 200),
                200);
        var entrada =
                entrada(
                        c,
                        ZonedDateTime.now(c.fuso())
                                .plusHours(3)
                                .withSecond(0)
                                .withNano(0)
                                .toOffsetDateTime()
                                .toString(),
                        id);
        entrada.put("metodo", "PIX");
        var resposta = criar(c, entrada);
        assertEquals(201, resposta.status(), resposta.toString());
        var nova = obj(resposta);
        assertEquals(150, ((Number) reserva(nova).get("precoTotal")).intValue());
        UUID checkout = UUID.fromString(nova.get("id").toString());
        gateway.alterar(checkout, null, "RECEIVED");
        requisitar(
                "POST",
                "/reservas/online/" + checkout + "/sincronizar",
                c.atleta().token(),
                null,
                200);
        var novaPaga = new Paga(c, checkout, reserva(nova).get("id").toString());
        cancelar(novaPaga, 50, 2);
        var beneficios = beneficios(c);
        assertEquals(2, beneficios.size());
        var restaurado =
                beneficios.stream().filter(b -> id.equals(b.get("id"))).findFirst().orElseThrow();
        assertNull(restaurado.get("reservaConsumidaId"));
        assertEquals(original.get("expiraEm"), restaurado.get("expiraEm"));
        assertEquals(25, ((Number) restaurado.get("percentual")).intValue());
        assertTrue(
                beneficios.stream().anyMatch(b -> ((Number) b.get("percentual")).intValue() == 50));
        requisitar(
                "POST",
                "/reservas/" + novaPaga.reserva() + "/cancelamento-arena/reembolso",
                c.atleta().token(),
                null,
                200);
        pagamentos.executarPendencias();
        assertEquals(
                1,
                contar(
                        "SELECT count(*) FROM financeiro.recebimentos_online WHERE checkout_id=?::uuid AND valor_devolvido=150",
                        checkout.toString()));
    }

    @Test
    void retencaoConcorrenteDoBeneficioNaoConsomeAntesDeConfirmarEExpiracaoLibera()
            throws Exception {
        var p = paga(true);
        var c = p.c();
        cancelar(p, 25, 1);
        String beneficio = beneficios(c).getFirst().get("id").toString();
        var primeira = entrada(c, c.inicio(), beneficio);
        primeira.put("metodo", "PIX");
        var segunda =
                entrada(c, OffsetDateTime.parse(c.inicio()).plusDays(1).toString(), beneficio);
        segunda.put("metodo", "PIX");
        List<Resposta> respostas;
        try (var executor = Executors.newFixedThreadPool(2)) {
            var a = executor.submit(() -> criar(c, primeira));
            var b = executor.submit(() -> criar(c, segunda));
            respostas = List.of(a.get(30, TimeUnit.SECONDS), b.get(30, TimeUnit.SECONDS));
        }
        assertEquals(List.of(201, 409), respostas.stream().map(Resposta::status).sorted().toList());
        var checkout =
                obj(respostas.stream().filter(r -> r.status() == 201).findFirst().orElseThrow());
        assertNull(beneficios(c).getFirst().get("reservaConsumidaId"));
        assertNotNull(beneficios(c).getFirst().get("reservaRetidaId"));
        sql(
                "UPDATE reservas.reservas SET expira_em=clock_timestamp()-interval '1 second' WHERE id=?::uuid",
                reserva(checkout).get("id").toString());
        expiracao.expirarLegado();
        assertNull(beneficios(c).getFirst().get("reservaRetidaId"));
        assertNull(beneficios(c).getFirst().get("reservaConsumidaId"));
        assertEquals(201, criar(c, primeira).status());
    }

    @Test
    void faltaDeEscolhaEmSeteDiasSolicitaReembolsoAutomaticamente() throws Exception {
        var p = paga(false);
        var c = p.c();
        cancelar(p, null, null);
        prepararTempoPassado(
                "UPDATE reservas.cancelamentos_arena SET cancelada_em=clock_timestamp()-interval '8 days',prazo_escolha=clock_timestamp()-interval '1 day' WHERE reserva_id=?",
                p.reserva());
        tratamentos.processarPrazos();
        pagamentos.executarPendencias();
        assertEquals(
                1,
                contar(
                        "SELECT count(*) FROM reservas.cancelamentos_arena WHERE reserva_id=?::uuid AND decisao='REEMBOLSO' AND automatica",
                        p.reserva()));
        assertEquals(
                1,
                contar(
                        "SELECT count(*) FROM financeiro.recebimentos_online WHERE checkout_id=?::uuid AND valor_devolvido=100",
                        p.checkout().toString()));
        requisitar(
                "POST",
                "/reservas/" + p.reserva() + "/cancelamento-arena/remarcar",
                c.atleta().token(),
                Map.of("quadraId", c.quadra(), "inicio", c.inicio()),
                409);
    }

    @Test
    void escolhasConcorrentesNaoGeramRemarcacaoEReembolsoJuntos() throws Exception {
        var p = paga(false);
        var c = p.c();
        cancelar(p, null, null);
        try (var executor = Executors.newFixedThreadPool(2)) {
            var a =
                    executor.submit(() ->
                            bruto(
                                    "POST",
                                    "/reservas/" + p.reserva() + "/cancelamento-arena/reembolso",
                                    c.atleta().token(),
                                    null));
            var b =
                    executor.submit(() ->
                            bruto(
                                    "POST",
                                    "/reservas/" + p.reserva() + "/cancelamento-arena/remarcar",
                                    c.atleta().token(),
                                    Map.of("quadraId", c.quadra(), "inicio", c.inicio())));
            assertEquals(
                    List.of(200, 409),
                    List.of(
                                    a.get(30, TimeUnit.SECONDS).status(),
                                    b.get(30, TimeUnit.SECONDS).status())
                            .stream()
                            .sorted()
                            .toList());
        }
        assertEquals(
                1,
                contar(
                        "SELECT count(*) FROM reservas.cancelamentos_arena WHERE reserva_id=?::uuid AND decisao IN ('REEMBOLSO','REMARCADA')",
                        p.reserva()));
    }

    @Test
    void depoisDoInicioNinguemCancelaOnlineENaoHaReembolso() throws Exception {
        var p = paga(true);
        var c = p.c();
        prepararTempoPassado(
                "UPDATE reservas.reservas SET inicio_em=clock_timestamp()-interval '10 minutes',fim_em=clock_timestamp()+interval '50 minutes' WHERE id=?",
                p.reserva());
        requisitar(
                "POST",
                "/gestao/reservas/" + p.reserva() + "/cancelar-online",
                c.gestor().token(),
                Map.of("motivo", "Tarde", "percentualBeneficio", 25),
                409);
        var previa =
                obj(
                        requisitar(
                                "GET",
                                "/reservas/online/" + p.checkout() + "/previa-cancelamento",
                                c.atleta().token(),
                                null,
                                200));
        assertEquals(false, previa.get("permitido"));
        assertEquals(0, ((Number) previa.get("valorReembolso")).intValue());
        requisitar(
                "POST",
                "/reservas/online/" + p.checkout() + "/cancelar",
                c.atleta().token(),
                Map.of("motivo", "Tarde"),
                409);
    }

    @Test
    void conclusaoAutorizaUmaAvaliacaoEReputacaoPublicaSemExporDadosPessoais() throws Exception {
        var p = paga(false);
        var c = p.c();
        var avaliacao =
                Map.of("reservaId", p.reserva(), "nota", 5, "comentario", "Quadra bem conservada");
        requisitar("POST", "/avaliacoes", c.atleta().token(), avaliacao, 409);
        requisitar(
                "POST",
                "/gestao/reservas/" + p.reserva() + "/concluir",
                c.gestor().token(),
                null,
                409);
        requisitar(
                "POST",
                "/gestao/reservas/" + p.reserva() + "/concluir",
                c.atleta().token(),
                null,
                403);
        var estranho = proprietario();
        requisitar(
                "POST",
                "/gestao/reservas/" + p.reserva() + "/concluir",
                estranho.token(),
                null,
                404);
        prepararTempoPassado(
                "UPDATE reservas.reservas SET inicio_em=clock_timestamp()-interval '2 hours',fim_em=clock_timestamp()-interval '1 hour' WHERE id=?",
                p.reserva());
        requisitar(
                "POST",
                "/gestao/reservas/" + p.reserva() + "/concluir",
                c.gestor().token(),
                null,
                200);
        requisitar(
                "POST",
                "/gestao/reservas/" + p.reserva() + "/concluir",
                c.gestor().token(),
                null,
                200);
        assertEquals(
                1,
                contar(
                        "SELECT count(*) FROM reservas.eventos_reserva WHERE reserva_id=?::uuid AND tipo='CONCLUSAO'",
                        p.reserva()));
        requisitar(
                "POST",
                "/gestao/reservas/" + p.reserva() + "/ausencia",
                c.gestor().token(),
                null,
                409);
        var outro = atleta();
        requisitar("POST", "/avaliacoes", outro.token(), avaliacao, 404);
        requisitar("POST", "/avaliacoes", null, avaliacao, 401);
        requisitar("POST", "/avaliacoes", c.gestor().token(), avaliacao, 403);
        requisitar(
                "POST",
                "/avaliacoes",
                c.atleta().token(),
                Map.of("reservaId", p.reserva(), "nota", 6),
                400);
        requisitar("POST", "/avaliacoes", c.atleta().token(), avaliacao, 201);
        requisitar("POST", "/avaliacoes", c.atleta().token(), avaliacao, 409);
        var reputacao =
                obj(
                        requisitar(
                                "GET",
                                "/catalogo/arenas/" + c.arena() + "/reputacao",
                                null,
                                null,
                                200));
        assertEquals(1, ((Number) reputacao.get("quantidadeAvaliacoes")).intValue());
        assertEquals(5, ((Number) reputacao.get("media")).intValue());
        assertEquals(
                1,
                lista(
                                requisitar(
                                        "GET",
                                        "/catalogo/quadras/" + c.quadra() + "/avaliacoes",
                                        null,
                                        null,
                                        200))
                        .size());
        var publica =
                lista(
                                requisitar(
                                        "GET",
                                        "/catalogo/arenas/" + c.arena() + "/avaliacoes",
                                        null,
                                        null,
                                        200))
                        .getFirst();
        assertFalse(publica.containsKey("atletaId"));
        assertFalse(publica.containsKey("cpf"));
        assertFalse(publica.containsKey("email"));
    }

    @Test
    void ausenciaNaoLiberaAvaliacaoEEnviosConcorrentesNaoDuplicam() throws Exception {
        var ausente = paga(false);
        var c = ausente.c();
        prepararTempoPassado(
                "UPDATE reservas.reservas SET inicio_em=clock_timestamp()-interval '2 hours',fim_em=clock_timestamp()-interval '1 hour' WHERE id=?",
                ausente.reserva());
        requisitar(
                "POST",
                "/gestao/reservas/" + ausente.reserva() + "/ausencia",
                c.gestor().token(),
                null,
                200);
        requisitar(
                "POST",
                "/avaliacoes",
                c.atleta().token(),
                Map.of("reservaId", ausente.reserva(), "nota", 1),
                409);
        var presente = paga(false);
        prepararTempoPassado(
                "UPDATE reservas.reservas SET inicio_em=clock_timestamp()-interval '2 hours',fim_em=clock_timestamp()-interval '1 hour' WHERE id=?",
                presente.reserva());
        requisitar(
                "POST",
                "/gestao/reservas/" + presente.reserva() + "/concluir",
                presente.c().gestor().token(),
                null,
                200);
        try (var executor = Executors.newFixedThreadPool(2)) {
            var a =
                    executor.submit(() ->
                            bruto(
                                    "POST",
                                    "/avaliacoes",
                                    presente.c().atleta().token(),
                                    Map.of("reservaId", presente.reserva(), "nota", 4)));
            var b =
                    executor.submit(() ->
                            bruto(
                                    "POST",
                                    "/avaliacoes",
                                    presente.c().atleta().token(),
                                    Map.of("reservaId", presente.reserva(), "nota", 3)));
            assertEquals(
                    List.of(201, 409),
                    List.of(
                                    a.get(30, TimeUnit.SECONDS).status(),
                                    b.get(30, TimeUnit.SECONDS).status())
                            .stream()
                            .sorted()
                            .toList());
        }
        assertEquals(
                1,
                contar(
                        "SELECT count(*) FROM avaliacoes.avaliacoes WHERE reserva_id=?::uuid",
                        presente.reserva()));
    }

    @Test
    void quitacaoPresencialPodeSerRegistradaDepoisDaConclusaoSemAceitarValorParcial()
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
                                        c.inicio()),
                                201));
        String id = reserva(presencial).get("id").toString();
        prepararTempoPassado(
                "UPDATE reservas.reservas SET inicio_em=clock_timestamp()-interval '2 hours',fim_em=clock_timestamp()-interval '1 hour' WHERE id=?",
                id);
        requisitar("POST", "/gestao/reservas/" + id + "/concluir", c.gestor().token(), null, 200);
        requisitar(
                "POST",
                "/gestao/reservas-presenciais/" + id + "/recebimento-dinheiro",
                c.gestor().token(),
                Map.of("valor", 50),
                400);
        requisitar(
                "POST",
                "/gestao/reservas-presenciais/" + id + "/recebimento-dinheiro",
                c.gestor().token(),
                Map.of("valor", 100),
                200);
        requisitar(
                "POST",
                "/gestao/reservas-presenciais/" + id + "/recebimento-dinheiro",
                c.gestor().token(),
                Map.of("valor", 100),
                200);
        assertEquals(
                1,
                contar(
                        "SELECT count(*) FROM reservas.recebimentos_presenciais WHERE reserva_id=?::uuid AND valor=100",
                        id));
    }
}
