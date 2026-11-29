package com.Juppi.serve.integracao;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.TestInstance;
import org.springframework.boot.test.context.SpringBootTest;

import java.net.URI;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;

@SpringBootTest(
        webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT,
        properties = {
            "spring.config.name=application-integration",
            "juppi.admin.inicializar=false"
        })
@TestInstance(TestInstance.Lifecycle.PER_CLASS)
class ApiIntegrationTest extends SuporteApiIntegration {
    @Test
    void pagamentoNaoConfiguradoNaoCriaRetencao() throws Exception {
        var conta = atleta();
        var resposta =
                bruto(
                        "POST",
                        "/reservas/online",
                        conta.token(),
                        Map.of(
                                "quadraId",
                                UUID.randomUUID().toString(),
                                "esporteId",
                                1,
                                "inicio",
                                "2026-11-10T14:00:00-03:00",
                                "metodo",
                                "PIX"),
                        Map.of("Idempotency-Key", UUID.randomUUID().toString()));
        assertEquals(503, resposta.status());
        assertEquals(
                0,
                contar(
                        "SELECT count(*) FROM financeiro.checkouts_reserva WHERE atleta_id=?::uuid",
                        conta.id()));
    }

    @Test
    void idadeMinimaProtegeCadastroEAdicaoDePerfilAtleta() throws Exception {
        LocalDate hoje = LocalDate.now(ZoneId.of("America/Sao_Paulo"));
        String email = prefixo + "-menor@juppi.invalid";
        var menor =
                Map.of(
                        "email",
                        email,
                        "senha",
                        senha,
                        "nomeCompleto",
                        "Atleta menor de idade",
                        "cpf",
                        "98765432100",
                        "dataNascimento",
                        hoje.minusYears(17).toString());
        var rejeitado = requisitar("POST", "/autenticacao/cadastro-atleta", null, menor, 400);
        assertEquals("ENTRADA_INVALIDA", obj(rejeitado).get("codigo"));
        assertTrue(((String) obj(rejeitado).get("erro")).contains("18 anos"));
        try (var conexao = dados.getConnection();
                var consulta =
                        conexao.prepareStatement(
                                "SELECT count(*) FROM identidade.usuarios WHERE email=?")) {
            consulta.setString(1, email);
            try (var resultado = consulta.executeQuery()) {
                assertTrue(resultado.next());
                assertEquals(0, resultado.getLong(1));
            }
        }
        var gestor = proprietario();
        requisitar(
                "POST",
                "/usuarios/eu/atleta",
                gestor.token(),
                Map.of(
                        "nomeCompleto",
                        "Gestor menor de idade",
                        "cpf",
                        "98765432100",
                        "dataNascimento",
                        hoje.minusYears(17).toString()),
                400);
        assertFalse(
                ((List<?>)
                                obj(requisitar("GET", "/usuarios/eu", gestor.token(), null, 200))
                                        .get("papeis"))
                        .contains("ATLETA"));
        requisitar(
                "POST",
                "/usuarios/eu/atleta",
                gestor.token(),
                Map.of(
                        "nomeCompleto",
                        "Gestor maior de idade",
                        "cpf",
                        "98765432100",
                        "dataNascimento",
                        hoje.minusYears(18).toString()),
                201);
    }

    @Test
    void fluxoCompletoPreservaContratosPermissoesEConcorrencia() throws Exception {
        requisitar("GET", "/saude", null, null, 200);
        requisitar("GET", "/gestao/arenas", null, null, 401);
        var atleta = atleta();
        var segundo = atleta();
        var gestor = proprietario();
        var estranho = proprietario();
        requisitar("GET", "/administracao/arenas", atleta.token(), null, 403);
        requisitar("GET", "/gestao/arenas", atleta.token(), null, 403);
        String cpf =
                String.format(
                        "%011d",
                        Math.floorMod(UUID.randomUUID().getMostSignificantBits(), 100000000000L));
        requisitar(
                "POST",
                "/usuarios/eu/atleta",
                gestor.token(),
                Map.of("nomeCompleto", "Gestor atleta", "cpf", cpf, "dataNascimento", "1995-01-01"),
                201);
        assertTrue(
                ((List<?>)
                                obj(requisitar("GET", "/usuarios/eu", gestor.token(), null, 200))
                                        .get("papeis"))
                        .contains("ATLETA"));
        var arenaEntrada =
                Map.of(
                        "nome",
                        prefixo,
                        "endereco",
                        "Endereco de teste",
                        "cidade",
                        "Goiania",
                        "estado",
                        "GO",
                        "latitude",
                        -16.68,
                        "longitude",
                        -49.25);
        var arena = obj(requisitar("POST", "/gestao/arenas", gestor.token(), arenaEntrada, 201));
        String arenaId = (String) arena.get("id");
        assertEquals("EM_ANALISE", arena.get("situacao"));
        requisitar("GET", "/catalogo/arenas/" + arenaId, null, null, 404);
        assertTrue(
                lista(requisitar("GET", "/catalogo/arenas?nome=" + prefixo, null, null, 200))
                        .isEmpty());
        requisitar("PUT", "/gestao/arenas/" + arenaId, estranho.token(), arenaEntrada, 404);
        int esporte =
                ((Number)
                                lista(requisitar("GET", "/catalogo/esportes", null, null, 200))
                                        .getFirst()
                                        .get("id"))
                        .intValue();
        var quadraEntrada =
                Map.of(
                        "nome",
                        "Quadra teste",
                        "esporteId",
                        esporte,
                        "precoHora",
                        99.9,
                        "coberta",
                        true);
        var quadra =
                obj(
                        requisitar(
                                "POST",
                                "/gestao/arenas/" + arenaId + "/quadras",
                                gestor.token(),
                                quadraEntrada,
                                201));
        String quadraId = (String) quadra.get("id");
        requisitar("POST", "/administracao/arenas/" + arenaId + "/aprovar", admin, null, 409);
        List<Map<String, Object>> horarios = new ArrayList<>();
        for (int dia = 0; dia < 7; dia++)
            horarios.add(Map.of("diaDaSemana", dia, "horaInicio", "08:00", "horaFim", "22:00"));
        requisitar(
                "PUT", "/gestao/quadras/" + quadraId + "/horarios", gestor.token(), horarios, 200);
        requisitar(
                "PUT",
                "/gestao/quadras/" + quadraId + "/horarios",
                gestor.token(),
                List.of(horarios.getFirst(), horarios.getFirst()),
                409);
        requisitar(
                "PUT",
                "/gestao/quadras/" + quadraId + "/horarios",
                gestor.token(),
                List.of(Map.of("diaDaSemana", 7, "horaInicio", "08:00", "horaFim", "22:00")),
                400);
        assertEquals(
                7,
                lista(
                                requisitar(
                                        "GET",
                                        "/gestao/quadras/" + quadraId + "/horarios",
                                        gestor.token(),
                                        null,
                                        200))
                        .size());
        requisitar(
                "POST",
                "/administracao/proprietarios/" + gestor.id() + "/aprovar",
                admin,
                null,
                204);
        requisitar("POST", "/administracao/arenas/" + arenaId + "/aprovar", admin, null, 204);
        requisitar("GET", "/catalogo/arenas/" + arenaId, null, null, 200);
        assertEquals(
                1,
                lista(
                                requisitar(
                                        "GET",
                                        "/catalogo/arenas?nome=" + prefixo + "&cidade=Goiania",
                                        null,
                                        null,
                                        200))
                        .size());
        String dia = LocalDate.now(ZoneId.of("America/Sao_Paulo")).plusDays(2).toString();
        String disponibilidade = "/catalogo/quadras/" + quadraId + "/disponibilidade?data=" + dia;
        assertEquals(14, lista(requisitar("GET", disponibilidade, null, null, 200)).size());
        // O caminho legado do atleta não pode mais gravar presenciais.
        solicitar(atleta, quadraId, esporte, dia + "T14:00:00-03:00", 403);
        String rotaPresencial = "/gestao/arenas/" + arenaId + "/reservas-presenciais";
        var entrada =
                Map.of(
                        "quadraId",
                        quadraId,
                        "esporteId",
                        esporte,
                        "modoInicio",
                        "AGENDADO",
                        "inicio",
                        dia + "T14:00:00-03:00",
                        "precoTotal",
                        0.01);
        requisitar("POST", rotaPresencial, atleta.token(), entrada, 403);
        requisitar("POST", rotaPresencial, estranho.token(), entrada, 404);
        requisitar(
                "POST",
                rotaPresencial,
                gestor.token(),
                Map.of(
                        "quadraId",
                        quadraId,
                        "esporteId",
                        esporte,
                        "modoInicio",
                        "AGENDADO",
                        "inicio",
                        dia + "T07:00:00-03:00"),
                409);
        requisitar(
                "POST",
                rotaPresencial,
                gestor.token(),
                Map.of(
                        "quadraId",
                        quadraId,
                        "esporteId",
                        esporte,
                        "modoInicio",
                        "AGENDADO",
                        "inicio",
                        "2000-01-01T14:00:00-03:00"),
                400);
        String vencedor;
        try (var executor = Executors.newFixedThreadPool(2)) {
            var f1 = executor.submit(() -> bruto("POST", rotaPresencial, gestor.token(), entrada));
            var f2 = executor.submit(() -> bruto("POST", rotaPresencial, gestor.token(), entrada));
            var a = f1.get(20, TimeUnit.SECONDS);
            var b = f2.get(20, TimeUnit.SECONDS);
            assertEquals(
                    List.of(201, 409),
                    java.util.stream.Stream.of(a.status(), b.status()).sorted().toList());
            vencedor =
                    (String) ((Map<?, ?>) obj(a.status() == 201 ? a : b).get("reserva")).get("id");
        }
        String detalhes = "/gestao/reservas-presenciais/" + vencedor;
        var presencial = obj(requisitar("GET", detalhes, gestor.token(), null, 200));
        var r = (Map<?, ?>) presencial.get("reserva");
        assertEquals("CONFIRMADA", r.get("status"));
        assertEquals(null, r.get("atletaId"));
        assertEquals(null, presencial.get("nomeCliente"));
        assertEquals(gestor.id(), presencial.get("registradaPor"));
        assertTrue(presencial.get("bloqueadaEm") != null);
        assertEquals("PENDENTE", presencial.get("situacaoRecebimento"));
        assertEquals(99.9, ((Number) r.get("precoTotal")).doubleValue());
        assertEquals(
                Duration.ofHours(1),
                Duration.between(
                        Instant.parse((String) r.get("inicio")),
                        Instant.parse((String) r.get("fim"))));
        assertEquals(
                0,
                contar(
                        "SELECT count(*) FROM reservas.reservas WHERE"
                                + " id=?::uuid AND atleta_id IS NOT NULL",
                        vencedor));
        requisitar("GET", "/reservas/" + vencedor, gestor.token(), null, 200);
        requisitar("GET", "/reservas/" + vencedor, atleta.token(), null, 404);
        requisitar("GET", detalhes, estranho.token(), null, 404);
        assertEquals(13, lista(requisitar("GET", disponibilidade, null, null, 200)).size());
        String configuracao = "/gestao/arenas/" + arenaId + "/configuracao-reservas";
        assertEquals(
                30,
                obj(requisitar("GET", configuracao, gestor.token(), null, 200))
                        .get("antecedenciaMinutos"));
        requisitar("PUT", configuracao, estranho.token(), Map.of("antecedenciaMinutos", 15), 404);
        requisitar("PUT", configuracao, gestor.token(), Map.of("antecedenciaMinutos", 14), 400);
        requisitar("PUT", configuracao, gestor.token(), Map.of("antecedenciaMinutos", 15), 200);
        assertEquals(
                15,
                obj(requisitar("GET", configuracao, gestor.token(), null, 200))
                        .get("antecedenciaMinutos"));
        assertEquals(
                1,
                contar(
                        "SELECT count(*) FROM catalogo.historico_configuracoes_reserva WHERE"
                                + " arena_id=?::uuid",
                        arenaId));
        requisitar(
                "POST",
                detalhes + "/recebimento-dinheiro",
                estranho.token(),
                Map.of("valor", 99.9),
                404);
        requisitar(
                "POST",
                detalhes + "/recebimento-dinheiro",
                gestor.token(),
                Map.of("valor", 50),
                400);
        try (var executor = Executors.newFixedThreadPool(2)) {
            var f1 =
                    executor.submit(() ->
                            bruto(
                                    "POST",
                                    detalhes + "/recebimento-dinheiro",
                                    gestor.token(),
                                    Map.of("valor", 99.9)));
            var f2 =
                    executor.submit(() ->
                            bruto(
                                    "POST",
                                    detalhes + "/recebimento-dinheiro",
                                    gestor.token(),
                                    Map.of("valor", 99.9)));
            assertEquals(200, f1.get(20, TimeUnit.SECONDS).status());
            assertEquals(200, f2.get(20, TimeUnit.SECONDS).status());
        }
        assertEquals(
                1,
                contar(
                        "SELECT count(*) FROM reservas.recebimentos_presenciais WHERE"
                                + " reserva_id=?::uuid",
                        vencedor));
        assertEquals(
                1,
                contar(
                        "SELECT count(*) FROM reservas.eventos_reserva WHERE reserva_id=?::uuid AND"
                                + " tipo='RECEBIMENTO_DINHEIRO'",
                        vencedor));
        var recebido = obj(requisitar("GET", detalhes, gestor.token(), null, 200));
        assertEquals("RECEBIDO", recebido.get("situacaoRecebimento"));
        assertEquals(gestor.id(), recebido.get("recebidoPor"));
        requisitar(
                "PUT",
                "/gestao/quadras/" + quadraId,
                gestor.token(),
                Map.of(
                        "nome",
                        "Quadra teste",
                        "esporteId",
                        esporte,
                        "precoHora",
                        120,
                        "coberta",
                        true),
                200);
        assertEquals(
                99.9,
                ((Number)
                                obj(requisitar(
                                                "GET",
                                                "/reservas/" + vencedor,
                                                gestor.token(),
                                                null,
                                                200))
                                        .get("precoTotal"))
                        .doubleValue());
        requisitar(
                "POST",
                detalhes + "/cancelar",
                estranho.token(),
                Map.of("motivo", "Sem permissão"),
                404);
        requisitar("POST", detalhes + "/cancelar", gestor.token(), Map.of("motivo", ""), 400);
        requisitar(
                "POST",
                detalhes + "/cancelar",
                gestor.token(),
                Map.of("motivo", "Cancelado pelo gestor"),
                200);
        requisitar(
                "POST", detalhes + "/cancelar", gestor.token(), Map.of("motivo", "Repetição"), 200);
        assertEquals(
                "RECEBIDO",
                obj(requisitar("GET", detalhes, gestor.token(), null, 200))
                        .get("situacaoRecebimento"));
        assertEquals(
                3,
                contar(
                        "SELECT count(*) FROM reservas.eventos_reserva WHERE reserva_id=?::uuid",
                        vencedor));
        assertEquals(14, lista(requisitar("GET", disponibilidade, null, null, 200)).size());
        requisitar(
                "POST",
                detalhes + "/recebimento-dinheiro",
                gestor.token(),
                Map.of("valor", 99.9),
                409);
        requisitar("POST", rotaPresencial, gestor.token(), entrada, 201);
        requisitar(
                "POST",
                rotaPresencial,
                gestor.token(),
                Map.of(
                        "quadraId",
                        quadraId,
                        "esporteId",
                        esporte,
                        "modoInicio",
                        "AGENDADO",
                        "inicio",
                        dia + "T15:00:00-03:00",
                        "nomeCliente",
                        "Cliente opcional",
                        "cpfCliente",
                        "12345678901"),
                201);
        requisitar(
                "POST",
                rotaPresencial,
                gestor.token(),
                Map.of(
                        "quadraId",
                        quadraId,
                        "esporteId",
                        esporte,
                        "modoInicio",
                        "AGENDADO",
                        "inicio",
                        dia + "T17:00:00-03:00",
                        "cpfCliente",
                        "123"),
                400);
        requisitar(
                "POST",
                rotaPresencial,
                gestor.token(),
                Map.of(
                        "quadraId",
                        quadraId,
                        "esporteId",
                        esporte,
                        "modoInicio",
                        "IMEDIATO",
                        "inicio",
                        dia + "T17:00:00-03:00"),
                400);
        assertEquals(12, lista(requisitar("GET", disponibilidade, null, null, 200)).size());
        requisitar(
                "PUT", "/gestao/quadras/" + quadraId + "/horarios", gestor.token(), List.of(), 409);
        requisitar("GET", "/reservas/minhas", atleta.token(), null, 200);
        requisitar("GET", "/gestao/arenas/" + arenaId + "/reservas", gestor.token(), null, 200);
        String checkoutExpiravel;
        try (var conexao = dados.getConnection();
                var comando =
                        conexao.prepareStatement(
                                """
                                INSERT INTO reservas.reservas(quadra_id,atleta_id,esporte_id,inicio_em,fim_em,
                                preco_total_contratado,percentual_pagamento_contratado,expira_em)
                                VALUES(?::uuid,?::uuid,?,?::timestamptz,?::timestamptz,120,100,now()+interval '500 milliseconds') RETURNING id
                                """)) {
            comando.setString(1, quadraId);
            comando.setString(2, atleta.id());
            comando.setInt(3, esporte);
            comando.setString(4, dia + "T20:00:00-03:00");
            comando.setString(5, dia + "T21:00:00-03:00");
            try (var retorno = comando.executeQuery()) {
                retorno.next();
                checkoutExpiravel = retorno.getString(1);
            }
        }
        boolean expirou = false;
        for (int tentativa = 0; tentativa < 100; tentativa++) {
            if (contar(
                            "SELECT count(*) FROM reservas.reservas WHERE id=?::uuid AND"
                                    + " status='EXPIRADA'",
                            checkoutExpiravel)
                    == 1) {
                expirou = true;
                break;
            }
            Thread.sleep(50);
        }
        assertTrue(expirou, "O agendador deve expirar a retenção automaticamente.");
        // A nova regra impede mudar o fuso com compromissos existentes.
        var compromissosFuturos = new java.util.ArrayList<String>();
        try (var conexao = dados.getConnection();
                var comando =
                        conexao.prepareStatement(
                                "SELECT id FROM reservas.reservas WHERE quadra_id=?::uuid AND"
                                        + " modalidade_reserva='PRESENCIAL' AND status='CONFIRMADA'")) {
            comando.setString(1, quadraId);
            try (var resultado = comando.executeQuery()) {
                while (resultado.next()) compromissosFuturos.add(resultado.getString(1));
            }
        }
        for (String reserva : compromissosFuturos)
            requisitar(
                    "POST",
                    "/gestao/reservas-presenciais/" + reserva + "/cancelar",
                    gestor.token(),
                    Map.of("motivo", "Preparação da etapa de início imediato"),
                    200);
        // Escolhe um fuso em que agora é meio-dia para validar início imediato sem depender da hora
        // do teste.
        int deslocamento = 12 - Instant.now().atOffset(java.time.ZoneOffset.UTC).getHour();
        String fusoImediato =
                deslocamento == 0
                        ? "Etc/GMT"
                        : "Etc/GMT"
                                + (deslocamento > 0 ? "-" + deslocamento : "+" + (-deslocamento));
        var arenaImediata = new java.util.HashMap<String, Object>(arenaEntrada);
        arenaImediata.put("fusoHorario", fusoImediato);
        requisitar("PUT", "/gestao/arenas/" + arenaId, gestor.token(), arenaImediata, 200);
        requisitar("POST", "/administracao/arenas/" + arenaId + "/aprovar", admin, null, 204);
        var imediato =
                obj(
                        requisitar(
                                "POST",
                                rotaPresencial,
                                gestor.token(),
                                Map.of(
                                        "quadraId",
                                        quadraId,
                                        "esporteId",
                                        esporte,
                                        "modoInicio",
                                        "IMEDIATO"),
                                201));
        var reservaImediata = (Map<?, ?>) imediato.get("reserva");
        assertTrue(
                Duration.between(
                                        Instant.parse((String) reservaImediata.get("inicio")),
                                        Instant.now())
                                .abs()
                                .compareTo(Duration.ofSeconds(15))
                        < 0);
        assertEquals(
                Duration.ofHours(1),
                Duration.between(
                        Instant.parse((String) reservaImediata.get("inicio")),
                        Instant.parse((String) reservaImediata.get("fim"))));
        requisitar(
                "POST",
                rotaPresencial,
                gestor.token(),
                Map.of("quadraId", quadraId, "esporteId", esporte, "modoInicio", "IMEDIATO"),
                409);
        requisitar(
                "POST",
                "/administracao/proprietarios/" + gestor.id() + "/rejeitar",
                admin,
                Map.of("motivo", "Teste de suspensão"),
                204);
        requisitar("GET", "/catalogo/arenas/" + arenaId, null, null, 404);
        requisitar("POST", rotaPresencial, gestor.token(), entrada, 409);
        requisitar("POST", "/autenticacao/logout", atleta.token(), null, 204);
        requisitar("GET", "/usuarios/eu", atleta.token(), null, 401);
    }

    @Test
    void cadastroComPerfilDuplicadoDesfazContaInteira() throws Exception {
        var primeiro = atleta();
        String email = prefixo + "-duplicado@juppi.invalid";
        requisitar(
                "POST",
                "/autenticacao/cadastro-atleta",
                null,
                Map.of(
                        "email",
                        email,
                        "senha",
                        senha,
                        "nomeCompleto",
                        "Duplicado",
                        "cpf",
                        primeiro.cpf(),
                        "dataNascimento",
                        "2000-01-01"),
                409);
        assertEquals(0, contar("SELECT count(*) FROM identidade.usuarios WHERE email=?", email));
    }

    @Test
    void cincoFalhasPersistidasBloqueiamLogin() throws Exception {
        var conta = atleta();
        for (int i = 0; i < 5; i++)
            requisitar(
                    "POST",
                    "/autenticacao/login",
                    null,
                    Map.of("email", conta.email(), "senha", "incorreta"),
                    401);
        requisitar(
                "POST",
                "/autenticacao/login",
                null,
                Map.of("email", conta.email(), "senha", senha),
                401);
        assertEquals(
                1,
                contar(
                        "SELECT count(*) FROM identidade.credenciais_usuarios WHERE"
                                + " usuario_id=?::uuid AND falhas_consecutivas=5 AND"
                                + " bloqueado_ate>now()",
                        conta.id()));
    }

    @Test
    void errosDeEntradaSaoTipadosESemValoresSensiveis() throws Exception {
        var resposta =
                obj(
                        requisitar(
                                "POST",
                                "/autenticacao/login",
                                null,
                                Map.of("email", "invalido", "senha", "valor-protegido"),
                                400));
        assertEquals("ENTRADA_INVALIDA", resposta.get("codigo"));
        assertTrue(resposta.containsKey("campos"));
        assertFalse(json.writeValueAsString(resposta).contains("valor-protegido"));
        requisitar("GET", "/catalogo/arenas/id-invalido", null, null, 400);
        requisitar("GET", "/rota-inexistente", admin, null, 404);
        requisitar(
                "GET",
                "/catalogo/quadras/" + UUID.randomUUID() + "/disponibilidade",
                null,
                null,
                400);
        requisitar(
                "POST",
                "/autenticacao/cadastro-proprietario",
                null,
                Map.of(
                        "email",
                        "enum@juppi.invalid",
                        "senha",
                        senha,
                        "razaoSocial",
                        "Arena",
                        "tipoDocumento",
                        "ADMIN",
                        "numeroDocumento",
                        "12345678901"),
                400);
    }

    @Test
    void openApiPublicaDtosEnumsEAutorizacaoBearer() throws Exception {
        var resposta =
                cliente.send(
                        HttpRequest.newBuilder(
                                        URI.create("http://127.0.0.1:" + porta + "/v3/api-docs"))
                                .GET()
                                .build(),
                        HttpResponse.BodyHandlers.ofString());
        assertEquals(200, resposta.statusCode());
        String documento = resposta.body();
        assertTrue(documento.contains("ArenaResponse"));
        assertTrue(documento.contains("ArenaRequest"));
        assertTrue(documento.contains("ReservaResponse"));
        assertTrue(documento.contains("SOLICITADA"));
        assertTrue(documento.contains("bearerAuth"));
        assertTrue(documento.contains("tipoDocumento"));
    }
}
