package com.Juppi.serve.integracao;

import static org.junit.jupiter.api.Assertions.*;

import com.Juppi.serve.financeiro.aplicacao.ProcessarPagamentos;
import com.Juppi.serve.reservas.aplicacao.ExpirarReservas;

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
class PerfisCrudIntegrationTest extends SuporteApiIntegration {
    @Autowired PagamentosOnlineIntegrationTest.GatewaySimulado gateway;
    @Autowired ExpirarReservas expirar;
    @Autowired ProcessarPagamentos processamento;

    record ArenaTeste(
            Conta atleta, Conta gestor, String arena, String quadra, int esporte, String inicio) {}

    ArenaTeste arena() throws Exception {
        var a = atleta();
        var g = proprietario();
        String arena =
                (String)
                        obj(requisitar(
                                        "POST",
                                        "/gestao/arenas",
                                        g.token(),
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
                                                -49.25),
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
                                        g.token(),
                                        Map.of(
                                                "nome",
                                                "Quadra perfil",
                                                "esporteId",
                                                esporte,
                                                "precoHora",
                                                100,
                                                "coberta",
                                                false),
                                        201))
                                .get("id");
        List<Map<String, Object>> horarios = new ArrayList<>();
        for (int d = 0; d < 7; d++)
            horarios.add(Map.of("diaDaSemana", d, "horaInicio", "08:00", "horaFim", "22:00"));
        requisitar("PUT", "/gestao/quadras/" + quadra + "/horarios", g.token(), horarios, 200);
        requisitar("POST", "/administracao/proprietarios/" + g.id() + "/aprovar", admin, null, 204);
        requisitar("POST", "/administracao/arenas/" + arena + "/aprovar", admin, null, 204);
        String inicio =
                LocalDate.now(ZoneId.of("America/Sao_Paulo")).plusDays(2) + "T14:00:00-03:00";
        return new ArenaTeste(a, g, arena, quadra, esporte, inicio);
    }

    Map<String, Object> perfil(Conta conta, String tipo) throws Exception {
        return obj(requisitar("GET", "/usuarios/eu/" + tipo, conta.token(), null, 200));
    }

    long versao(Conta conta, String tipo) throws Exception {
        return ((Number) perfil(conta, tipo).get("versao")).longValue();
    }

    Map<String, Object> online(ArenaTeste a) throws Exception {
        var r =
                bruto(
                        "POST",
                        "/reservas/online",
                        a.atleta().token(),
                        Map.of(
                                "quadraId",
                                a.quadra(),
                                "esporteId",
                                a.esporte(),
                                "inicio",
                                a.inicio(),
                                "metodo",
                                "PIX"),
                        Map.of("Idempotency-Key", UUID.randomUUID().toString()));
        assertEquals(201, r.status(), String.valueOf(r.corpo()));
        return obj(r);
    }

    void sql(String texto, Object... args) throws Exception {
        try (var c = dados.getConnection();
                var s = c.prepareStatement(texto)) {
            for (int i = 0; i < args.length; i++) s.setObject(i + 1, args[i]);
            s.executeUpdate();
        }
    }

    String entrar(Conta c) throws Exception {
        return (String)
                obj(requisitar(
                                "POST",
                                "/autenticacao/login",
                                null,
                                Map.of("email", c.email(), "senha", senha),
                                200))
                        .get("token");
    }

    Conta comToken(Conta c, String token) {
        return new Conta(c.id(), token, c.email(), c.cpf());
    }

    @Test
    void consultaDetalhadaEEdicaoSaoDoProprioAtleta() throws Exception {
        var a = atleta();
        var outro = atleta();
        var antes = perfil(a, "atleta");
        assertEquals(a.id(), antes.get("usuarioId"));
        assertEquals(a.cpf(), antes.get("cpf"));
        assertEquals("2000-01-01", antes.get("dataNascimento"));
        assertEquals(0, ((Number) antes.get("versao")).longValue());
        assertFalse(json.writeValueAsString(antes).contains("hashSenha"));
        var editado =
                obj(
                        requisitar(
                                "PUT",
                                "/usuarios/eu/atleta",
                                a.token(),
                                Map.of(
                                        "nomeCompleto",
                                        " Atleta atualizado ",
                                        "versao",
                                        0,
                                        "cpf",
                                        "99999999999",
                                        "dataNascimento",
                                        "2015-01-01",
                                        "usuarioId",
                                        outro.id(),
                                        "papeis",
                                        List.of("ADMINISTRADOR")),
                                200));
        assertEquals("Atleta atualizado", editado.get("nomeCompleto"));
        assertEquals(a.cpf(), editado.get("cpf"));
        assertEquals("2000-01-01", editado.get("dataNascimento"));
        assertEquals(1, ((Number) editado.get("versao")).longValue());
        assertEquals("Atleta de teste", perfil(outro, "atleta").get("nomeCompleto"));
        assertEquals(
                "Atleta atualizado",
                obj(requisitar("GET", "/usuarios/eu", a.token(), null, 200)).get("nomeAtleta"));
        requisitar("GET", "/usuarios/eu/atleta", null, null, 401);
        requisitar("GET", "/usuarios/eu/proprietario", a.token(), null, 403);
        requisitar(
                "PUT",
                "/usuarios/" + outro.id() + "/atleta",
                a.token(),
                Map.of("nomeCompleto", "Tentativa", "versao", 0),
                404);
        assertEquals(
                1,
                contar(
                        "SELECT count(*) FROM identidade.eventos_perfil WHERE usuario_id=?::uuid"
                                + " AND campos_alterados=ARRAY['nomeCompleto']::text[]",
                        a.id()));
    }

    @Test
    void entradasInvalidasEVersaoAntigaNaoSobrescrevemPerfil() throws Exception {
        var a = atleta();
        requisitar(
                "PUT",
                "/usuarios/eu/atleta",
                a.token(),
                Map.of("nomeCompleto", " ", "versao", 0),
                400);
        requisitar("PUT", "/usuarios/eu/atleta", a.token(), Map.of("nomeCompleto", "Novo"), 400);
        requisitar(
                "PUT",
                "/usuarios/eu/atleta",
                a.token(),
                Map.of("nomeCompleto", "Novo", "versao", -1),
                400);
        requisitar(
                "PUT",
                "/usuarios/eu/atleta",
                a.token(),
                Map.of("nomeCompleto", "Novo", "versao", 0),
                200);
        requisitar(
                "PUT",
                "/usuarios/eu/atleta",
                a.token(),
                Map.of("nomeCompleto", "Velho", "versao", 0),
                409);
        requisitar("DELETE", "/usuarios/eu/atleta?versao=0", a.token(), null, 409);
        assertEquals("Novo", perfil(a, "atleta").get("nomeCompleto"));
    }

    @Test
    void doisUpdatesComMesmaVersaoNaoPerdemAlteracao() throws Exception {
        var a = atleta();
        try (var executor = Executors.newFixedThreadPool(2)) {
            var x =
                    executor.submit(() ->
                            bruto(
                                    "PUT",
                                    "/usuarios/eu/atleta",
                                    a.token(),
                                    Map.of("nomeCompleto", "Nome um", "versao", 0)));
            var y =
                    executor.submit(() ->
                            bruto(
                                    "PUT",
                                    "/usuarios/eu/atleta",
                                    a.token(),
                                    Map.of("nomeCompleto", "Nome dois", "versao", 0)));
            assertEquals(
                    List.of(200, 409),
                    java.util.stream.Stream.of(
                                    x.get(20, TimeUnit.SECONDS).status(),
                                    y.get(20, TimeUnit.SECONDS).status())
                            .sorted()
                            .toList());
        }
        assertEquals(1, versao(a, "atleta"));
    }

    @Test
    void contatoMantemAprovacaoERazaoSocialPedeNovaAnaliseSemCancelarReserva() throws Exception {
        var a = arena();
        var c = online(a);
        UUID checkout = UUID.fromString((String) c.get("id"));
        gateway.alterar(checkout, null, "RECEIVED");
        requisitar(
                "POST",
                "/reservas/online/" + checkout + "/sincronizar",
                a.atleta().token(),
                null,
                200);
        var p = perfil(a.gestor(), "proprietario");
        long v = ((Number) p.get("versao")).longValue();
        var contato =
                obj(
                        requisitar(
                                "PUT",
                                "/usuarios/eu/proprietario",
                                a.gestor().token(),
                                Map.of(
                                        "razaoSocial",
                                        p.get("razaoSocial"),
                                        "nomeFantasia",
                                        "Arena fantasia",
                                        "telefone",
                                        "11999999999",
                                        "versao",
                                        v),
                                200));
        assertEquals("APROVADA", contato.get("situacao"));
        requisitar("GET", "/catalogo/arenas/" + a.arena(), null, null, 200);
        var novo =
                obj(
                        requisitar(
                                "PUT",
                                "/usuarios/eu/proprietario",
                                a.gestor().token(),
                                Map.of(
                                        "razaoSocial",
                                        "Titular atualizado",
                                        "nomeFantasia",
                                        "Arena fantasia",
                                        "telefone",
                                        "11999999999",
                                        "versao",
                                        v + 1),
                                200));
        assertEquals("PENDENTE", novo.get("situacao"));
        assertEquals(a.gestor().cpf(), novo.get("numeroDocumento"));
        requisitar("GET", "/catalogo/arenas/" + a.arena(), null, null, 404);
        assertEquals(
                1,
                contar(
                        "SELECT count(*) FROM catalogo.arenas WHERE id=?::uuid AND"
                                + " situacao_publicacao='SUSPENSA' AND ativa",
                        a.arena()));
        assertEquals(
                1,
                contar(
                        "SELECT count(*) FROM identidade.proprietarios WHERE id=?::uuid AND"
                                + " validado_por_usuario_id IS NULL AND validado_em IS NULL",
                        a.gestor().id()));
        assertEquals(
                "CONFIRMADA",
                ((Map<?, ?>)
                                obj(requisitar(
                                                "GET",
                                                "/reservas/online/" + checkout,
                                                a.atleta().token(),
                                                null,
                                                200))
                                        .get("reserva"))
                        .get("status"));
        requisitar(
                "POST",
                "/administracao/proprietarios/" + a.gestor().id() + "/aprovar",
                admin,
                null,
                204);
        requisitar(
                "PUT",
                "/usuarios/eu/proprietario",
                a.gestor().token(),
                Map.of("razaoSocial", "Titular atualizado", "versao", v + 2),
                409);
    }

    @Test
    void desativarUmPerfilMantemOutroERevogaTokensAnteriores() throws Exception {
        var g = proprietario();
        requisitar(
                "POST",
                "/usuarios/eu/atleta",
                g.token(),
                Map.of(
                        "nomeCompleto",
                        "Gestor atleta",
                        "cpf",
                        g.cpf(),
                        "dataNascimento",
                        "2000-01-01"),
                201);
        var r = obj(requisitar("DELETE", "/usuarios/eu/atleta?versao=0", g.token(), null, 200));
        assertEquals(false, r.get("contaDesativada"));
        assertEquals(List.of("PROPRIETARIO"), r.get("perfisRestantes"));
        requisitar("GET", "/usuarios/eu", g.token(), null, 401);
        var novo = comToken(g, entrar(g));
        assertEquals(g.id(), perfil(novo, "proprietario").get("usuarioId"));
        requisitar("GET", "/usuarios/eu/atleta", novo.token(), null, 403);
        assertEquals(
                1,
                contar(
                        "SELECT count(*) FROM identidade.atletas WHERE id=?::uuid AND excluido_em"
                                + " IS NOT NULL",
                        g.id()));
        assertEquals(
                1,
                contar(
                        "SELECT count(*) FROM identidade.usuarios WHERE id=?::uuid AND ativo AND"
                                + " excluido_em IS NULL",
                        g.id()));
        requisitar(
                "POST",
                "/usuarios/eu/atleta",
                novo.token(),
                Map.of(
                        "nomeCompleto",
                        "Outro nome",
                        "cpf",
                        g.cpf(),
                        "dataNascimento",
                        "2000-01-01"),
                409);
    }

    @Test
    void desativarUltimoPerfilMantemHistoricoEImpedeLogin() throws Exception {
        var a = atleta();
        String segundoToken = entrar(a);
        var r = obj(requisitar("DELETE", "/usuarios/eu/atleta?versao=0", a.token(), null, 200));
        assertEquals(true, r.get("contaDesativada"));
        assertEquals(List.of(), r.get("perfisRestantes"));
        requisitar("GET", "/usuarios/eu", a.token(), null, 401);
        requisitar("GET", "/usuarios/eu", segundoToken, null, 401);
        requisitar(
                "POST",
                "/autenticacao/login",
                null,
                Map.of("email", a.email(), "senha", senha),
                401);
        assertEquals(
                1,
                contar(
                        "SELECT count(*) FROM identidade.usuarios WHERE id=?::uuid AND NOT ativo"
                                + " AND excluido_em IS NOT NULL",
                        a.id()));
        assertEquals(
                1,
                contar(
                        "SELECT count(*) FROM identidade.atletas WHERE id=?::uuid AND cpf=? AND"
                                + " excluido_em IS NOT NULL",
                        a.id(),
                        a.cpf()));
        assertEquals(
                0,
                contar(
                        "SELECT count(*) FROM identidade.sessoes_usuarios WHERE usuario_id=?::uuid"
                                + " AND revogada_em IS NULL",
                        a.id()));
    }

    @Test
    void proprietarioSemPendenciasDesativaArenasSemApagarDados() throws Exception {
        var a = arena();
        long v = versao(a.gestor(), "proprietario");
        requisitar(
                "DELETE", "/usuarios/eu/proprietario?versao=" + v, a.gestor().token(), null, 200);
        requisitar("GET", "/catalogo/arenas/" + a.arena(), null, null, 404);
        assertEquals(
                1,
                contar(
                        "SELECT count(*) FROM catalogo.arenas WHERE id=?::uuid AND NOT ativa AND"
                                + " situacao_publicacao='SUSPENSA' AND excluido_em IS NULL",
                        a.arena()));
        assertEquals(
                1, contar("SELECT count(*) FROM catalogo.quadras WHERE id=?::uuid", a.quadra()));
        var erro =
                assertThrows(
                        java.sql.SQLException.class,
                        () ->
                                sql(
                                        """
                                        INSERT INTO reservas.reservas(quadra_id,esporte_id,inicio_em,fim_em,status,preco_total_contratado,
                                          percentual_pagamento_contratado,modalidade_reserva,registrada_por_usuario_id)
                                        VALUES(?::uuid,?,?::timestamptz,?::timestamptz,'CONFIRMADA',100,0,'PRESENCIAL',?::uuid)
                                        """,
                                        a.quadra(),
                                        a.esporte(),
                                        a.inicio(),
                                        OffsetDateTime.parse(a.inicio()).plusHours(1).toString(),
                                        a.gestor().id()));
        assertEquals("23514", erro.getSQLState());
    }

    @Test
    void reservaOnlinePendenteBloqueiaAtletaEProprietario() throws Exception {
        var a = arena();
        online(a);
        requisitar("DELETE", "/usuarios/eu/atleta?versao=0", a.atleta().token(), null, 409);
        requisitar(
                "DELETE",
                "/usuarios/eu/proprietario?versao=" + versao(a.gestor(), "proprietario"),
                a.gestor().token(),
                null,
                409);
        perfil(a.atleta(), "atleta");
        perfil(a.gestor(), "proprietario");
        assertEquals(
                0,
                contar(
                        "SELECT count(*) FROM identidade.eventos_perfil WHERE usuario_id=?::uuid"
                                + " AND acao='DESATIVACAO'",
                        a.atleta().id()));
    }

    @Test
    void obrigacaoDeReembolsoImpedeDesativarAteConciliar() throws Exception {
        var a = arena();
        UUID id = UUID.fromString((String) online(a).get("id"));
        var p = gateway.alterar(id, null, "RECEIVED");
        requisitar(
                "POST", "/reservas/online/" + id + "/sincronizar", a.atleta().token(), null, 200);
        gateway.falhaReembolsoIndeterminado.set(true);
        requisitar(
                "POST",
                "/reservas/online/" + id + "/cancelar",
                a.atleta().token(),
                Map.of("motivo", "Teste de cancelamento"),
                200);
        requisitar("DELETE", "/usuarios/eu/atleta?versao=0", a.atleta().token(), null, 409);
        gateway.alterarPorId(p.id(), null, "REFUNDED");
        requisitar(
                "POST", "/reservas/online/" + id + "/sincronizar", a.atleta().token(), null, 200);
        requisitar("DELETE", "/usuarios/eu/atleta?versao=0", a.atleta().token(), null, 200);
        assertEquals(
                1,
                contar(
                        "SELECT count(*) FROM financeiro.recebimentos_online WHERE"
                                + " id_pagamento_provedor=? AND situacao='REEMBOLSADO'",
                        p.id()));
    }

    @Test
    void perfilAtletaPodeSairMesmoComReservasDaArenaDoOutroPerfil() throws Exception {
        var a = arena();
        var g = a.gestor();
        requisitar(
                "POST",
                "/usuarios/eu/atleta",
                g.token(),
                Map.of(
                        "nomeCompleto",
                        "Gestor atleta",
                        "cpf",
                        g.cpf(),
                        "dataNascimento",
                        "2000-01-01"),
                201);
        requisitar(
                "POST",
                "/gestao/arenas/" + a.arena() + "/reservas-presenciais",
                g.token(),
                Map.of(
                        "quadraId",
                        a.quadra(),
                        "esporteId",
                        a.esporte(),
                        "modoInicio",
                        "AGENDADO",
                        "inicio",
                        a.inicio()),
                201);
        var r = obj(requisitar("DELETE", "/usuarios/eu/atleta?versao=0", g.token(), null, 200));
        assertEquals(false, r.get("contaDesativada"));
        var novo = comToken(g, entrar(g));
        requisitar("GET", "/gestao/arenas/" + a.arena() + "/reservas", novo.token(), null, 200);
        requisitar(
                "DELETE",
                "/usuarios/eu/proprietario?versao=" + versao(novo, "proprietario"),
                novo.token(),
                null,
                409);
    }

    @Test
    void desativacaoConcorrenteComNovaReservaNaoProduzReservaDeAtletaInativo() throws Exception {
        var a = arena();
        Resposta criacao;
        Resposta desativacao;
        try (var executor = Executors.newFixedThreadPool(2)) {
            var x =
                    executor.submit(() ->
                            bruto(
                                    "POST",
                                    "/reservas/online",
                                    a.atleta().token(),
                                    Map.of(
                                            "quadraId",
                                            a.quadra(),
                                            "esporteId",
                                            a.esporte(),
                                            "inicio",
                                            a.inicio(),
                                            "metodo",
                                            "PIX"),
                                    Map.of("Idempotency-Key", UUID.randomUUID().toString())));
            var y =
                    executor.submit(() ->
                            bruto(
                                    "DELETE",
                                    "/usuarios/eu/atleta?versao=0",
                                    a.atleta().token(),
                                    null));
            criacao = x.get(20, TimeUnit.SECONDS);
            desativacao = y.get(20, TimeUnit.SECONDS);
        }
        assertFalse(criacao.status() == 201 && desativacao.status() == 200);
        assertTrue(
                Set.of(201, 401, 403, 404, 409).contains(criacao.status()),
                String.valueOf(criacao));
        assertTrue(Set.of(200, 409).contains(desativacao.status()), String.valueOf(desativacao));
        assertEquals(
                0,
                contar(
                        "SELECT count(*) FROM reservas.reservas r JOIN identidade.atletas a ON"
                                + " a.id=r.atleta_id WHERE a.id=?::uuid AND a.excluido_em IS NOT NULL"
                                + " AND r.status='PAGAMENTO_PENDENTE'",
                        a.atleta().id()));
    }

    @Test
    void bancoProtegeDocumentosNascimentoEAuditoria() throws Exception {
        var a = atleta();
        var g = proprietario();
        assertEquals(
                "23514",
                assertThrows(
                                java.sql.SQLException.class,
                                () ->
                                        sql(
                                                "UPDATE identidade.atletas SET cpf='99999999999'"
                                                        + " WHERE id=?::uuid",
                                                a.id()))
                        .getSQLState());
        assertEquals(
                "23514",
                assertThrows(
                                java.sql.SQLException.class,
                                () ->
                                        sql(
                                                "UPDATE identidade.atletas SET"
                                                        + " data_nascimento='2001-01-01' WHERE"
                                                        + " id=?::uuid",
                                                a.id()))
                        .getSQLState());
        assertEquals(
                "23514",
                assertThrows(
                                java.sql.SQLException.class,
                                () ->
                                        sql(
                                                "UPDATE identidade.proprietarios SET"
                                                        + " numero_documento='99999999999' WHERE"
                                                        + " id=?::uuid",
                                                g.id()))
                        .getSQLState());
        requisitar(
                "PUT",
                "/usuarios/eu/atleta",
                a.token(),
                Map.of("nomeCompleto", "Nome auditado", "versao", 0),
                200);
        assertEquals(
                "23514",
                assertThrows(
                                java.sql.SQLException.class,
                                () ->
                                        sql(
                                                "DELETE FROM identidade.eventos_perfil WHERE"
                                                        + " usuario_id=?::uuid",
                                                a.id()))
                        .getSQLState());
    }

    @Test
    void encerramentoNaoImpedeConciliacaoDePagamentoTardio() throws Exception {
        var a = arena();
        var checkout = online(a);
        UUID id = UUID.fromString((String) checkout.get("id"));
        String reserva = (String) ((Map<?, ?>) checkout.get("reserva")).get("id");
        sql(
                "UPDATE reservas.reservas SET expira_em=now()-interval '1 second' WHERE id=?::uuid",
                reserva);
        expirar.expirarLegado();
        requisitar("DELETE", "/usuarios/eu/atleta?versao=0", a.atleta().token(), null, 200);
        var p = gateway.alterar(id, null, "RECEIVED");
        processamento.receber(
                new com.Juppi.serve.financeiro.dominio.EventoProvedor(
                        "evt_" + UUID.randomUUID(),
                        "CHECKOUT_PAID",
                        gateway.externos.get(id),
                        null,
                        null));
        processamento.executarPendencias();
        assertEquals(
                1,
                contar(
                        "SELECT count(*) FROM financeiro.recebimentos_online WHERE"
                                + " id_pagamento_provedor=? AND situacao='REEMBOLSADO'",
                        p.id()));
        assertEquals(
                1,
                contar(
                        "SELECT count(*) FROM reservas.reservas WHERE id=?::uuid AND"
                                + " status='EXPIRADA'",
                        reserva));
    }

    @Test
    void falhaNaAuditoriaDesfazDesativacaoDePerfilContaSessoesEArena() throws Exception {
        var cenario = arena();
        var gestor = cenario.gestor();
        long versaoAtual = versao(gestor, "proprietario");
        long sessoesAtivas =
                contar(
                        "SELECT count(*) FROM identidade.sessoes_usuarios WHERE usuario_id=?::uuid"
                                + " AND revogada_em IS NULL",
                        gestor.id());
        // Falha controlada somente no banco isolado e para este usuário de teste.
        sql(
                """
                CREATE FUNCTION identidade.rejeitar_auditoria_refino_teste() RETURNS trigger AS $$
                BEGIN
                    IF NEW.usuario_id=TG_ARGV[0]::uuid THEN
                        RAISE EXCEPTION 'Falha de auditoria simulada pelo teste' USING ERRCODE='XX000';
                    END IF;
                    RETURN NEW;
                END; $$ LANGUAGE plpgsql
                """);
        try {
            sql(
                    "CREATE TRIGGER rejeitar_auditoria_refino_teste BEFORE INSERT ON"
                            + " identidade.eventos_perfil FOR EACH ROW EXECUTE FUNCTION"
                            + " identidade.rejeitar_auditoria_refino_teste('"
                            + UUID.fromString(gestor.id())
                            + "')");
            try {
                requisitar(
                        "DELETE",
                        "/usuarios/eu/proprietario?versao=" + versaoAtual,
                        gestor.token(),
                        null,
                        500);
                assertEquals(versaoAtual, versao(gestor, "proprietario"));
                requisitar("GET", "/catalogo/arenas/" + cenario.arena(), null, null, 200);
                assertEquals(
                        1,
                        contar(
                                "SELECT count(*) FROM identidade.usuarios WHERE id=?::uuid AND"
                                        + " ativo AND excluido_em IS NULL",
                                gestor.id()));
                assertEquals(
                        1,
                        contar(
                                "SELECT count(*) FROM identidade.usuarios_papeis WHERE"
                                        + " usuario_id=?::uuid AND papel='PROPRIETARIO'",
                                gestor.id()));
                assertEquals(
                        sessoesAtivas,
                        contar(
                                "SELECT count(*) FROM identidade.sessoes_usuarios WHERE"
                                        + " usuario_id=?::uuid AND revogada_em IS NULL",
                                gestor.id()));
                assertEquals(
                        1,
                        contar(
                                "SELECT count(*) FROM catalogo.arenas WHERE id=?::uuid AND ativa"
                                        + " AND situacao_publicacao='PUBLICADA'",
                                cenario.arena()));
                assertEquals(
                        0,
                        contar(
                                "SELECT count(*) FROM identidade.eventos_perfil WHERE"
                                        + " usuario_id=?::uuid AND acao='DESATIVACAO'",
                                gestor.id()));
            } finally {
                sql("DROP TRIGGER rejeitar_auditoria_refino_teste ON identidade.eventos_perfil");
            }
        } finally {
            sql("DROP FUNCTION identidade.rejeitar_auditoria_refino_teste()");
        }
    }
}
