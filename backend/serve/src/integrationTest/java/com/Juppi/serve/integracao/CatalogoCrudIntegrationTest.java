package com.Juppi.serve.integracao;

import static org.junit.jupiter.api.Assertions.*;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;

import java.sql.SQLException;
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
class CatalogoCrudIntegrationTest extends SuporteApiIntegration {
    @Autowired PagamentosOnlineIntegrationTest.GatewaySimulado gateway;

    @Test
    void cadastroPorSessaoExibeUnidadeIluminacaoEGradeDaDuracaoConfigurada() throws Exception {
        var c = criarCenario();
        String rota = "/gestao/arenas/" + c.arena() + "/quadras";
        var entrada = new HashMap<String, Object>();
        entrada.put("nome", "Sessão de teste");
        entrada.put("esporteIds", c.modalidades());
        entrada.put("unidadeCobranca", "POR_SESSAO");
        entrada.put("precoSessao", 45);
        entrada.put("duracaoSessaoMinutos", 25);
        entrada.put("iluminada", true);
        var q = obj(requisitar("POST", rota, c.gestor().token(), entrada, 201));
        String id = (String) q.get("id");
        assertEquals("POR_SESSAO", q.get("unidadeCobranca"));
        assertEquals(true, q.get("iluminada"));
        assertNull(q.get("precoHora"));
        requisitar(
                "PUT",
                "/gestao/quadras/" + id + "/horarios",
                c.gestor().token(),
                List.of(
                        Map.of(
                                "diaDaSemana",
                                OffsetDateTime.parse(c.inicio()).getDayOfWeek().getValue() % 7,
                                "horaInicio",
                                "08:00",
                                "horaFim",
                                "10:00")),
                200);
        var grade =
                lista(
                        requisitar(
                                "GET",
                                "/catalogo/quadras/"
                                        + id
                                        + "/disponibilidade?data="
                                        + c.inicio().substring(0, 10),
                                null,
                                null,
                                200));
        assertEquals(4, grade.size());
        assertEquals(25, ((Number) grade.getFirst().get("duracaoMinutos")).intValue());
        assertEquals("POR_SESSAO", grade.getFirst().get("unidadeCobranca"));
        assertEquals(45, ((Number) grade.getFirst().get("preco")).intValue());
        entrada.put("precoSessao", 0);
        requisitar("POST", rota, c.gestor().token(), entrada, 400);
        entrada.put("precoSessao", 45);
        entrada.put("precoHora", 30);
        requisitar("POST", rota, c.gestor().token(), entrada, 400);
    }

    @Test
    void buscaValidaIntervaloInteiroEGeocodificacaoSemConfiguracaoNaoInventaResposta()
            throws Exception {
        var c = criarCenario();
        String inicio = OffsetDateTime.parse(c.inicio()).toInstant().toString();
        String fim = OffsetDateTime.parse(c.inicio()).plusHours(2).toInstant().toString();
        String consulta =
                "/catalogo/quadras-disponiveis?latitude=-16.68&longitude=-49.25&inicio="
                        + inicio
                        + "&fim="
                        + fim
                        + "&unidadeCobranca=POR_HORA";
        assertTrue(
                lista(requisitar("GET", consulta, null, null, 200)).stream()
                        .anyMatch(q -> c.quadra().equals(q.get("quadraId"))));
        presencial(c);
        assertTrue(
                lista(requisitar("GET", consulta, null, null, 200)).stream()
                        .noneMatch(q -> c.quadra().equals(q.get("quadraId"))));
        requisitar("GET", "/localizacao/geocodificar?endereco=Goiania", null, null, 401);
        requisitar(
                "GET", "/localizacao/geocodificar?endereco=Goiania", c.atleta().token(), null, 503);
    }

    record Cenario(
            Conta gestor,
            Conta atleta,
            String arena,
            String quadra,
            List<Integer> modalidades,
            String inicio) {}

    Cenario criarCenario() throws Exception {
        var gestor = proprietario();
        var atleta = atleta();
        var modalidades =
                lista(requisitar("GET", "/catalogo/esportes", null, null, 200)).stream()
                        .limit(2)
                        .map(esporte -> ((Number) esporte.get("id")).intValue())
                        .toList();
        assertEquals(2, modalidades.size());
        var arena =
                obj(
                        requisitar(
                                "POST",
                                "/gestao/arenas",
                                gestor.token(),
                                Map.of(
                                        "nome",
                                        prefixo + UUID.randomUUID(),
                                        "endereco",
                                        "Endereço teste",
                                        "cidade",
                                        "Goiânia",
                                        "estado",
                                        "GO",
                                        "latitude",
                                        -16.68,
                                        "longitude",
                                        -49.25),
                                201));
        String arenaId = (String) arena.get("id");
        String quadraId =
                (String)
                        obj(requisitar(
                                        "POST",
                                        "/gestao/arenas/" + arenaId + "/quadras",
                                        gestor.token(),
                                        entradaQuadra("Quadra catálogo", modalidades, 100),
                                        201))
                                .get("id");
        List<Map<String, Object>> horarios = new ArrayList<>();
        for (int dia = 0; dia < 7; dia++)
            horarios.add(Map.of("diaDaSemana", dia, "horaInicio", "08:00", "horaFim", "22:00"));
        requisitar(
                "PUT", "/gestao/quadras/" + quadraId + "/horarios", gestor.token(), horarios, 200);
        requisitar(
                "POST",
                "/administracao/proprietarios/" + gestor.id() + "/aprovar",
                admin,
                null,
                204);
        requisitar("POST", "/administracao/arenas/" + arenaId + "/aprovar", admin, null, 204);
        return new Cenario(
                gestor,
                atleta,
                arenaId,
                quadraId,
                modalidades,
                LocalDate.now(ZoneId.of("America/Sao_Paulo")).plusDays(2) + "T14:00:00-03:00");
    }

    Map<String, Object> entradaQuadra(String nome, List<Integer> modalidades, int preco) {
        return Map.of("nome", nome, "esporteIds", modalidades, "precoHora", preco, "coberta", true);
    }

    Map<String, Object> quadra(Cenario cenario) throws Exception {
        return obj(
                requisitar(
                        "GET",
                        "/gestao/quadras/" + cenario.quadra(),
                        cenario.gestor().token(),
                        null,
                        200));
    }

    Map<String, Object> arena(Cenario cenario) throws Exception {
        return obj(
                requisitar(
                        "GET",
                        "/gestao/arenas/" + cenario.arena(),
                        cenario.gestor().token(),
                        null,
                        200));
    }

    Map<String, Object> presencial(Cenario cenario) throws Exception {
        var resposta =
                obj(
                        requisitar(
                                "POST",
                                "/gestao/arenas/" + cenario.arena() + "/reservas-presenciais",
                                cenario.gestor().token(),
                                Map.of(
                                        "quadraId",
                                        cenario.quadra(),
                                        "esporteId",
                                        cenario.modalidades().getFirst(),
                                        "modoInicio",
                                        "AGENDADO",
                                        "inicio",
                                        cenario.inicio()),
                                201));
        @SuppressWarnings("unchecked")
        var reserva = (Map<String, Object>) resposta.get("reserva");
        return reserva;
    }

    Map<String, Object> online(Cenario cenario) throws Exception {
        var resposta =
                bruto(
                        "POST",
                        "/reservas/online",
                        cenario.atleta().token(),
                        Map.of(
                                "quadraId",
                                cenario.quadra(),
                                "esporteId",
                                cenario.modalidades().getFirst(),
                                "inicio",
                                cenario.inicio(),
                                "metodo",
                                "PIX"),
                        Map.of("Idempotency-Key", UUID.randomUUID().toString()));
        assertEquals(201, resposta.status(), String.valueOf(resposta.corpo()));
        return obj(resposta);
    }

    void sql(String comando, Object... parametros) throws Exception {
        try (var conexao = dados.getConnection();
                var instrucao = conexao.prepareStatement(comando)) {
            for (int indice = 0; indice < parametros.length; indice++)
                instrucao.setObject(indice + 1, parametros[indice]);
            instrucao.executeUpdate();
        }
    }

    @Test
    void consultaIndividualEListaAgrupamModalidadesSemDuplicarQuadra() throws Exception {
        var cenario = criarCenario();
        var resultado = quadra(cenario);
        assertEquals(cenario.quadra(), resultado.get("id"));
        assertEquals(true, resultado.get("ativa"));
        assertEquals(2, ((List<?>) resultado.get("modalidades")).size());
        assertEquals(
                cenario.modalidades().stream().min(Integer::compareTo).orElseThrow(),
                ((Number) resultado.get("esporteId")).intValue());
        var listagem =
                lista(
                        requisitar(
                                "GET",
                                "/gestao/arenas/" + cenario.arena() + "/quadras",
                                cenario.gestor().token(),
                                null,
                                200));
        assertEquals(1, listagem.size());
        var estranho = proprietario();
        requisitar("GET", "/gestao/quadras/" + cenario.quadra(), estranho.token(), null, 404);
        requisitar(
                "GET", "/gestao/quadras/" + cenario.quadra(), cenario.atleta().token(), null, 403);
        requisitar("GET", "/gestao/quadras/" + cenario.quadra(), null, null, 401);
    }

    @Test
    void validaModalidadesPrecoENaoPermiteMisturarContratoAntigoComNovo() throws Exception {
        var cenario = criarCenario();
        String rota = "/gestao/arenas/" + cenario.arena() + "/quadras";
        for (var modalidades :
                List.of(
                        List.<Integer>of(),
                        List.of(cenario.modalidades().getFirst(), cenario.modalidades().getFirst()),
                        List.of(2147483647)))
            requisitar(
                    "POST",
                    rota,
                    cenario.gestor().token(),
                    entradaQuadra("Inválida", modalidades, 10),
                    400);
        var ambiguo = new HashMap<>(entradaQuadra("Inválida", cenario.modalidades(), 10));
        ambiguo.put("esporteId", cenario.modalidades().getFirst());
        requisitar("POST", rota, cenario.gestor().token(), ambiguo, 400);
        requisitar(
                "POST",
                rota,
                cenario.gestor().token(),
                Map.of("nome", "Inválida", "precoHora", 10),
                400);
        requisitar(
                "POST",
                rota,
                cenario.gestor().token(),
                entradaQuadra("Inválida", cenario.modalidades(), -1),
                400);
    }

    @Test
    void contatoEDescricaoMantemAprovacaoNomeExigeNovaAnalise() throws Exception {
        var cenario = criarCenario();
        var entrada = new HashMap<>(arena(cenario));
        entrada.put("descricao", "Descrição atualizada");
        entrada.put("telefoneContato", "11999999999");
        var resposta =
                obj(
                        requisitar(
                                "PUT",
                                "/gestao/arenas/" + cenario.arena(),
                                cenario.gestor().token(),
                                entrada,
                                200));
        assertEquals("PUBLICADA", resposta.get("situacao"));
        requisitar("GET", "/catalogo/arenas/" + cenario.arena(), null, null, 200);
        entrada.put("nome", "Nome atualizado");
        resposta =
                obj(
                        requisitar(
                                "PUT",
                                "/gestao/arenas/" + cenario.arena(),
                                cenario.gestor().token(),
                                entrada,
                                200));
        assertEquals("EM_ANALISE", resposta.get("situacao"));
        requisitar("GET", "/catalogo/arenas/" + cenario.arena(), null, null, 404);
        assertEquals(
                1,
                contar(
                        "SELECT count(*) FROM catalogo.arenas WHERE id=?::uuid AND publicada_em IS"
                                + " NULL AND publicada_por_usuario_id IS NULL",
                        cenario.arena()));
    }

    @Test
    void pausaQuadraOcultaDisponibilidadeEMantemGestaoEReativacao() throws Exception {
        var cenario = criarCenario();
        String rota = "/gestao/quadras/" + cenario.quadra();
        requisitar("POST", rota + "/pausar", cenario.gestor().token(), null, 204);
        requisitar("POST", rota + "/pausar", cenario.gestor().token(), null, 204);
        assertEquals(false, quadra(cenario).get("ativa"));
        assertTrue(
                lista(
                                requisitar(
                                        "GET",
                                        "/catalogo/arenas/" + cenario.arena() + "/quadras",
                                        null,
                                        null,
                                        200))
                        .isEmpty());
        requisitar(
                "GET",
                "/catalogo/quadras/"
                        + cenario.quadra()
                        + "/disponibilidade?data="
                        + cenario.inicio().substring(0, 10),
                null,
                null,
                404);
        requisitar("POST", rota + "/reativar", cenario.gestor().token(), null, 204);
        assertEquals(true, quadra(cenario).get("ativa"));
        assertEquals(
                1,
                contar(
                        "SELECT count(*) FROM catalogo.eventos_catalogo WHERE recurso_id=?::uuid"
                                + " AND acao='PAUSA'",
                        cenario.quadra()));
    }

    @Test
    void pausaArenaNaoReativaQuadraPausadaNemContornaRejeicaoAdministrativa() throws Exception {
        var cenario = criarCenario();
        requisitar(
                "POST",
                "/gestao/quadras/" + cenario.quadra() + "/pausar",
                cenario.gestor().token(),
                null,
                204);
        String rota = "/gestao/arenas/" + cenario.arena();
        requisitar("POST", rota + "/pausar", cenario.gestor().token(), null, 204);
        requisitar("GET", "/catalogo/arenas/" + cenario.arena(), null, null, 404);
        requisitar(
                "POST", "/administracao/arenas/" + cenario.arena() + "/rejeitar", admin, null, 204);
        requisitar("POST", rota + "/reativar", cenario.gestor().token(), null, 204);
        assertEquals(false, quadra(cenario).get("ativa"));
        assertEquals("REJEITADA", arena(cenario).get("situacao"));
        requisitar("GET", "/catalogo/arenas/" + cenario.arena(), null, null, 404);
    }

    @Test
    void exclusaoLogicaDaArenaPreservaDadosEExcluiQuadrasSemReativacao() throws Exception {
        var cenario = criarCenario();
        requisitar(
                "DELETE", "/gestao/arenas/" + cenario.arena(), cenario.gestor().token(), null, 204);
        requisitar("GET", "/gestao/arenas/" + cenario.arena(), cenario.gestor().token(), null, 404);
        requisitar(
                "GET", "/gestao/quadras/" + cenario.quadra(), cenario.gestor().token(), null, 404);
        requisitar(
                "POST",
                "/gestao/arenas/" + cenario.arena() + "/reativar",
                cenario.gestor().token(),
                null,
                404);
        assertEquals(
                1,
                contar(
                        "SELECT count(*) FROM catalogo.arenas WHERE id=?::uuid AND NOT ativa AND"
                                + " excluido_em IS NOT NULL",
                        cenario.arena()));
        assertEquals(
                1,
                contar(
                        "SELECT count(*) FROM catalogo.quadras WHERE id=?::uuid AND NOT ativa AND"
                                + " excluido_em IS NOT NULL",
                        cenario.quadra()));
        assertEquals(
                2,
                contar(
                        "SELECT count(*) FROM catalogo.esportes_quadra WHERE quadra_id=?::uuid",
                        cenario.quadra()));
    }

    @Test
    void reservaPresencialBloqueiaPausaEExclusaoMasNaoOutraQuadra() throws Exception {
        var cenario = criarCenario();
        presencial(cenario);
        for (String rota :
                List.of(
                        "/gestao/arenas/" + cenario.arena(),
                        "/gestao/quadras/" + cenario.quadra())) {
            requisitar("POST", rota + "/pausar", cenario.gestor().token(), null, 409);
            requisitar("DELETE", rota, cenario.gestor().token(), null, 409);
        }
        String livre =
                (String)
                        obj(requisitar(
                                        "POST",
                                        "/gestao/arenas/" + cenario.arena() + "/quadras",
                                        cenario.gestor().token(),
                                        entradaQuadra("Outra quadra", cenario.modalidades(), 100),
                                        201))
                                .get("id");
        requisitar(
                "POST",
                "/gestao/quadras/" + livre + "/pausar",
                cenario.gestor().token(),
                null,
                204);
        requisitar("DELETE", "/gestao/quadras/" + livre, cenario.gestor().token(), null, 204);
        assertEquals(true, quadra(cenario).get("ativa"));
    }

    @Test
    void novaArenaDoMesmoTitularNaoHerdaPendenciasDeOutraArena() throws Exception {
        var cenario = criarCenario();
        presencial(cenario);
        var outra =
                obj(
                        requisitar(
                                "POST",
                                "/gestao/arenas",
                                cenario.gestor().token(),
                                Map.of(
                                        "nome",
                                        "Outra arena",
                                        "endereco",
                                        "Rua teste",
                                        "cidade",
                                        "Goiânia",
                                        "estado",
                                        "GO",
                                        "latitude",
                                        -16.68,
                                        "longitude",
                                        -49.25),
                                201));
        requisitar(
                "DELETE", "/gestao/arenas/" + outra.get("id"), cenario.gestor().token(), null, 204);
    }

    @Test
    void edicaoProtegeFusoModalidadeUtilizadaEPrecoContratado() throws Exception {
        var cenario = criarCenario();
        var reserva = presencial(cenario);
        var entrada = new HashMap<>(arena(cenario));
        entrada.put("fusoHorario", "America/Manaus");
        requisitar(
                "PUT", "/gestao/arenas/" + cenario.arena(), cenario.gestor().token(), entrada, 409);
        String rota = "/gestao/quadras/" + cenario.quadra();
        requisitar(
                "PUT",
                rota,
                cenario.gestor().token(),
                entradaQuadra("Quadra catálogo", List.of(cenario.modalidades().getLast()), 150),
                409);
        assertEquals(100, ((Number) quadra(cenario).get("precoHora")).intValue());
        requisitar(
                "PUT",
                rota,
                cenario.gestor().token(),
                entradaQuadra("Quadra catálogo", List.of(cenario.modalidades().getFirst()), 150),
                200);
        assertEquals(150, ((Number) quadra(cenario).get("precoHora")).intValue());
        assertEquals(
                1,
                contar(
                        "SELECT count(*) FROM reservas.reservas WHERE id=?::uuid AND"
                                + " preco_total_contratado=100",
                        (String) reserva.get("id")));
        assertEquals(
                1,
                contar(
                        "SELECT count(*) FROM catalogo.esportes_quadra WHERE quadra_id=?::uuid AND"
                                + " NOT ativa",
                        cenario.quadra()));
    }

    @Test
    void remocaoDeModalidadePreservaReservaCanceladaHistorica() throws Exception {
        var cenario = criarCenario();
        String reserva = (String) presencial(cenario).get("id");
        requisitar(
                "POST",
                "/gestao/reservas-presenciais/" + reserva + "/cancelar",
                cenario.gestor().token(),
                Map.of("motivo", "Teste de histórico"),
                200);
        requisitar(
                "PUT",
                "/gestao/quadras/" + cenario.quadra(),
                cenario.gestor().token(),
                entradaQuadra("Quadra catálogo", List.of(cenario.modalidades().getLast()), 100),
                200);
        assertEquals(1, contar("SELECT count(*) FROM reservas.reservas WHERE id=?::uuid", reserva));
        assertEquals(
                2,
                contar(
                        "SELECT count(*) FROM catalogo.esportes_quadra WHERE quadra_id=?::uuid",
                        cenario.quadra()));
        requisitar(
                "DELETE",
                "/gestao/quadras/" + cenario.quadra(),
                cenario.gestor().token(),
                null,
                204);
        assertEquals(1, contar("SELECT count(*) FROM reservas.reservas WHERE id=?::uuid", reserva));
    }

    @Test
    void bloqueioOnlineValidoProtegePausaExclusaoEHorarios() throws Exception {
        var cenario = criarCenario();
        online(cenario);
        requisitar(
                "POST",
                "/gestao/quadras/" + cenario.quadra() + "/pausar",
                cenario.gestor().token(),
                null,
                409);
        requisitar(
                "DELETE", "/gestao/arenas/" + cenario.arena(), cenario.gestor().token(), null, 409);
        requisitar(
                "PUT",
                "/gestao/quadras/" + cenario.quadra() + "/horarios",
                cenario.gestor().token(),
                List.of(),
                409);
        assertEquals(
                7,
                lista(
                                requisitar(
                                        "GET",
                                        "/gestao/quadras/" + cenario.quadra() + "/horarios",
                                        cenario.gestor().token(),
                                        null,
                                        200))
                        .size());
    }

    @Test
    void reembolsoPendenteBloqueiaExclusaoAteConciliacao() throws Exception {
        var cenario = criarCenario();
        UUID checkout = UUID.fromString((String) online(cenario).get("id"));
        var pagamento = gateway.alterar(checkout, null, "RECEIVED");
        requisitar(
                "POST",
                "/reservas/online/" + checkout + "/sincronizar",
                cenario.atleta().token(),
                null,
                200);
        gateway.falhaReembolsoIndeterminado.set(true);
        try {
            requisitar(
                    "POST",
                    "/reservas/online/" + checkout + "/cancelar",
                    cenario.atleta().token(),
                    Map.of("motivo", "Teste de reembolso"),
                    200);
            requisitar(
                    "DELETE",
                    "/gestao/quadras/" + cenario.quadra(),
                    cenario.gestor().token(),
                    null,
                    409);
            gateway.alterarPorId(pagamento.id(), null, "REFUNDED");
            requisitar(
                    "POST",
                    "/reservas/online/" + checkout + "/sincronizar",
                    cenario.atleta().token(),
                    null,
                    200);
            requisitar(
                    "DELETE",
                    "/gestao/quadras/" + cenario.quadra(),
                    cenario.gestor().token(),
                    null,
                    204);
        } finally {
            gateway.falhaReembolsoIndeterminado.set(false);
        }
    }

    @Test
    void mutacoesExigemTitularidadeEPapelSemExporRecursoAlheio() throws Exception {
        var cenario = criarCenario();
        var estranho = proprietario();
        for (String rota :
                List.of(
                        "/gestao/arenas/" + cenario.arena(),
                        "/gestao/quadras/" + cenario.quadra())) {
            requisitar("POST", rota + "/pausar", estranho.token(), null, 404);
            requisitar("POST", rota + "/reativar", estranho.token(), null, 404);
            requisitar("DELETE", rota, estranho.token(), null, 404);
            requisitar("POST", rota + "/pausar", cenario.atleta().token(), null, 403);
            requisitar("DELETE", rota, null, null, 401);
        }
        assertEquals(true, arena(cenario).get("ativa"));
        assertEquals(true, quadra(cenario).get("ativa"));
    }

    @Test
    void pausaConcorrenteComReservaOnlineNaoDeixaReservaEmQuadraPausada() throws Exception {
        var cenario = criarCenario();
        Resposta criacao;
        Resposta pausa;
        try (var executor = Executors.newFixedThreadPool(2)) {
            var reserva =
                    executor.submit(() ->
                            bruto(
                                    "POST",
                                    "/reservas/online",
                                    cenario.atleta().token(),
                                    Map.of(
                                            "quadraId",
                                            cenario.quadra(),
                                            "esporteId",
                                            cenario.modalidades().getFirst(),
                                            "inicio",
                                            cenario.inicio(),
                                            "metodo",
                                            "PIX"),
                                    Map.of("Idempotency-Key", UUID.randomUUID().toString())));
            var desativacao =
                    executor.submit(() ->
                            bruto(
                                    "POST",
                                    "/gestao/quadras/" + cenario.quadra() + "/pausar",
                                    cenario.gestor().token(),
                                    null));
            criacao = reserva.get(30, TimeUnit.SECONDS);
            pausa = desativacao.get(30, TimeUnit.SECONDS);
        }
        assertTrue(Set.of(201, 404, 409).contains(criacao.status()), String.valueOf(criacao));
        assertTrue(Set.of(204, 409).contains(pausa.status()), String.valueOf(pausa));
        assertFalse(criacao.status() == 201 && pausa.status() == 204);
        assertEquals(
                0,
                contar(
                        "SELECT count(*) FROM reservas.reservas r JOIN catalogo.quadras q ON"
                                + " q.id=r.quadra_id WHERE q.id=?::uuid AND NOT q.ativa AND"
                                + " r.status='PAGAMENTO_PENDENTE' AND r.expira_em>now()",
                        cenario.quadra()));
    }

    @Test
    void exclusaoConcorrenteComCadastroNaoDeixaQuadraAtivaEmArenaExcluida() throws Exception {
        var cenario = criarCenario();
        try (var executor = Executors.newFixedThreadPool(2)) {
            var cadastro =
                    executor.submit(() ->
                            bruto(
                                    "POST",
                                    "/gestao/arenas/" + cenario.arena() + "/quadras",
                                    cenario.gestor().token(),
                                    entradaQuadra("Concorrente", cenario.modalidades(), 100)));
            var exclusao =
                    executor.submit(() ->
                            bruto(
                                    "DELETE",
                                    "/gestao/arenas/" + cenario.arena(),
                                    cenario.gestor().token(),
                                    null));
            var resultadoCadastro = cadastro.get(30, TimeUnit.SECONDS);
            var resultadoExclusao = exclusao.get(30, TimeUnit.SECONDS);
            assertTrue(
                    Set.of(201, 404, 409).contains(resultadoCadastro.status()),
                    String.valueOf(resultadoCadastro));
            assertEquals(204, resultadoExclusao.status(), String.valueOf(resultadoExclusao));
        }
        assertEquals(
                0,
                contar(
                        "SELECT count(*) FROM catalogo.quadras q JOIN catalogo.arenas a ON"
                                + " a.id=q.arena_id WHERE a.id=?::uuid AND a.excluido_em IS NOT NULL"
                                + " AND q.excluido_em IS NULL",
                        cenario.arena()));
    }

    @Test
    void bancoImpedePausaDiretaComReservaEPreservaEventosDeAuditoria() throws Exception {
        var cenario = criarCenario();
        presencial(cenario);
        var erro =
                assertThrows(
                        SQLException.class,
                        () ->
                                sql(
                                        "UPDATE catalogo.quadras SET ativa=false WHERE id=?::uuid",
                                        cenario.quadra()));
        assertEquals("23514", erro.getSQLState());
        erro =
                assertThrows(
                        SQLException.class,
                        () ->
                                sql(
                                        "DELETE FROM catalogo.eventos_catalogo WHERE"
                                                + " recurso_id=?::uuid",
                                        cenario.quadra()));
        assertEquals("23514", erro.getSQLState());
        assertEquals(true, quadra(cenario).get("ativa"));
    }

    @Test
    void falhaNaAuditoriaDesfazPausaDaArena() throws Exception {
        var cenario = criarCenario();
        sql(
                """
                CREATE FUNCTION catalogo.rejeitar_evento_teste() RETURNS trigger AS $$
                BEGIN
                  IF NEW.recurso_id=TG_ARGV[0]::uuid THEN
                    RAISE EXCEPTION 'Falha interna simulada' USING ERRCODE='XX000';
                  END IF;
                  RETURN NEW;
                END; $$ LANGUAGE plpgsql
                """);
        try {
            sql(
                    "CREATE TRIGGER rejeitar_evento_teste BEFORE INSERT ON"
                            + " catalogo.eventos_catalogo FOR EACH ROW EXECUTE FUNCTION"
                            + " catalogo.rejeitar_evento_teste('"
                            + UUID.fromString(cenario.arena())
                            + "')");
            try {
                requisitar(
                        "POST",
                        "/gestao/arenas/" + cenario.arena() + "/pausar",
                        cenario.gestor().token(),
                        null,
                        500);
                assertEquals(true, arena(cenario).get("ativa"));
                requisitar("GET", "/catalogo/arenas/" + cenario.arena(), null, null, 200);
            } finally {
                sql("DROP TRIGGER rejeitar_evento_teste ON catalogo.eventos_catalogo");
            }
        } finally {
            sql("DROP FUNCTION catalogo.rejeitar_evento_teste()");
        }
    }
}
