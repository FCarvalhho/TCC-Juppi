package com.Juppi.serve.integracao;

import static org.junit.jupiter.api.Assertions.*;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.sql.SQLException;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;

@SpringBootTest(
        webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT,
        properties = {
            "spring.config.name=application-integration",
            "juppi.admin.inicializar=false",
            "juppi.pagamentos.habilitado=false"
        })
class ModalidadesBuscaIntegrationTest extends SuporteApiIntegration {
    record Cenario(Conta gestor, String arena, String quadra, int esporte) {}

    private String codificar(String valor) {
        return URLEncoder.encode(valor, StandardCharsets.UTF_8);
    }

    private String nomeNovo() {
        return "Jógo Especial " + UUID.randomUUID().toString().substring(0, 8);
    }

    private String inicio() {
        return LocalDate.now(ZoneId.of("America/Sao_Paulo")).plusDays(2) + "T14:00:00-03:00";
    }

    private Cenario cenario(Conta gestor, boolean publicar) throws Exception {
        int esporte =
                ((Number)
                                lista(requisitar("GET", "/catalogo/esportes", null, null, 200))
                                        .getFirst()
                                        .get("id"))
                        .intValue();
        String arena =
                (String)
                        obj(requisitar(
                                        "POST",
                                        "/gestao/arenas",
                                        gestor.token(),
                                        Map.of(
                                                "nome",
                                                "Arena Férias "
                                                        + UUID.randomUUID()
                                                                .toString()
                                                                .substring(0, 8),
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
        String quadra =
                (String)
                        obj(requisitar(
                                        "POST",
                                        "/gestao/arenas/" + arena + "/quadras",
                                        gestor.token(),
                                        Map.of(
                                                "nome",
                                                "Quadra de modalidades",
                                                "esporteId",
                                                esporte,
                                                "precoHora",
                                                100),
                                        201))
                                .get("id");
        var horarios = new ArrayList<Map<String, Object>>();
        for (int dia = 0; dia < 7; dia++)
            horarios.add(Map.of("diaDaSemana", dia, "horaInicio", "08:00", "horaFim", "22:00"));
        requisitar("PUT", "/gestao/quadras/" + quadra + "/horarios", gestor.token(), horarios, 200);
        var c = new Cenario(gestor, arena, quadra, esporte);
        if (publicar) publicar(c);
        return c;
    }

    private void publicar(Cenario c) throws Exception {
        requisitar(
                "POST",
                "/administracao/proprietarios/" + c.gestor().id() + "/aprovar",
                admin,
                null,
                204);
        requisitar("POST", "/administracao/arenas/" + c.arena() + "/aprovar", admin, null, 204);
    }

    private String rota(Cenario c) {
        return "/gestao/arenas/" + c.arena() + "/modalidades";
    }

    private Map<String, Object> adicionar(Cenario c, String nome, String descricao)
            throws Exception {
        return obj(
                requisitar(
                        "POST",
                        rota(c),
                        c.gestor().token(),
                        Map.of("nome", nome, "descricao", descricao),
                        200));
    }

    private void associar(Cenario c, int modalidade, int status) throws Exception {
        requisitar(
                "PUT",
                "/gestao/quadras/" + c.quadra(),
                c.gestor().token(),
                Map.of(
                        "nome",
                        "Quadra de modalidades",
                        "precoHora",
                        100,
                        "esporteIds",
                        List.of(c.esporte(), modalidade)),
                status);
    }

    private boolean contem(List<Map<String, Object>> itens, int id) {
        return itens.stream().anyMatch(i -> ((Number) i.get("id")).intValue() == id);
    }

    @Test
    void administradorCadastraGlobalComPermissoesValidacaoEDuplicidadeNormalizada()
            throws Exception {
        var atleta = atleta();
        var gestor = proprietario();
        String nome = nomeNovo();
        var entrada = Map.of("nome", nome, "descricao", "Modalidade global de demonstração");
        requisitar("POST", "/administracao/modalidades", null, entrada, 401);
        requisitar("POST", "/administracao/modalidades", atleta.token(), entrada, 403);
        requisitar("POST", "/administracao/modalidades", gestor.token(), entrada, 403);
        var criada = obj(requisitar("POST", "/administracao/modalidades", admin, entrada, 201));
        int id = ((Number) criada.get("id")).intValue();
        assertEquals("GLOBAL", criada.get("abrangencia"));
        assertTrue(contem(lista(requisitar("GET", "/catalogo/esportes", null, null, 200)), id));
        String repetido = nome.toUpperCase(Locale.ROOT).replace("Ó", "O").replace("É", "E");
        requisitar(
                "POST",
                "/administracao/modalidades",
                admin,
                Map.of("nome", " " + repetido + " "),
                409);
        requisitar("POST", "/administracao/modalidades", admin, Map.of("nome", "  "), 400);
        requisitar(
                "POST", "/administracao/modalidades", admin, Map.of("nome", "x".repeat(51)), 400);
        assertEquals(
                1,
                contar(
                        "SELECT count(*) FROM catalogo.eventos_modalidade WHERE esporte_id=?::int"
                                + " AND acao='CADASTRO_GLOBAL'",
                        String.valueOf(id)));
        var c = cenario(gestor, false);
        var reutilizada = adicionar(c, repetido, "Esta descrição não deve substituir a global");
        assertEquals(id, ((Number) reutilizada.get("id")).intValue());
        assertEquals(criada.get("descricao"), reutilizada.get("descricao"));
    }

    @Test
    void modalidadeDaArenaNaoVazaParaOutraArenaNemPodeSerAssociadaPorIdAOutroEspaco()
            throws Exception {
        var gestor = proprietario();
        var a = cenario(gestor, false);
        var b = cenario(gestor, false);
        var estranho = proprietario();
        var atleta = atleta();
        String nome = nomeNovo();
        requisitar("POST", rota(a), null, Map.of("nome", nome), 401);
        requisitar("POST", rota(a), atleta.token(), Map.of("nome", nome), 403);
        requisitar("POST", rota(a), estranho.token(), Map.of("nome", nome), 404);
        requisitar("GET", rota(a), estranho.token(), null, 404);
        var criada = adicionar(a, nome, "Descrição da arena A");
        int id = ((Number) criada.get("id")).intValue();
        assertEquals("ARENA", criada.get("abrangencia"));
        assertTrue(
                contem(
                        lista(
                                requisitar(
                                        "GET",
                                        rota(a) + "?nome=" + codificar(nome),
                                        gestor.token(),
                                        null,
                                        200)),
                        id));
        assertFalse(
                contem(
                        lista(
                                requisitar(
                                        "GET",
                                        rota(b) + "?nome=" + codificar(nome),
                                        gestor.token(),
                                        null,
                                        200)),
                        id));
        assertFalse(contem(lista(requisitar("GET", "/catalogo/esportes", null, null, 200)), id));
        associar(b, id, 400);
        try (var conexao = dados.getConnection();
                var comando =
                        conexao.prepareStatement(
                                "INSERT INTO catalogo.esportes_quadra(quadra_id,esporte_id)"
                                        + " VALUES(?::uuid,?::int)")) {
            comando.setString(1, b.quadra());
            comando.setInt(2, id);
            assertEquals(
                    "23514",
                    assertThrows(SQLException.class, comando::executeUpdate).getSQLState());
        }
        associar(a, id, 200);
        assertTrue(
                lista(
                                requisitar(
                                        "GET",
                                        "/catalogo/modalidades?nome=" + codificar(nome),
                                        null,
                                        null,
                                        200))
                        .isEmpty());
        publicar(a);
        var publica =
                lista(
                        requisitar(
                                "GET",
                                "/catalogo/modalidades?nome=" + codificar(nome),
                                null,
                                null,
                                200));
        assertTrue(contem(publica, id));
        assertNull(publica.getFirst().get("descricao"));
        var mesma = adicionar(b, nome.toUpperCase(Locale.ROOT), "Descrição da arena B");
        assertEquals(id, ((Number) mesma.get("id")).intValue());
        associar(b, id, 200);
        assertEquals("Descrição da arena B", mesma.get("descricao"));
        assertEquals(
                "Descrição da arena A",
                lista(
                                requisitar(
                                        "GET",
                                        rota(a) + "?nome=" + codificar(nome),
                                        gestor.token(),
                                        null,
                                        200))
                        .getFirst()
                        .get("descricao"));
        adicionar(a, nome, "Repetição não deve mudar a descrição");
        assertEquals(
                2,
                contar(
                        "SELECT count(*) FROM catalogo.esportes_arenas WHERE esporte_id=?::int",
                        String.valueOf(id)));
        assertEquals(
                2,
                contar(
                        "SELECT count(*) FROM catalogo.eventos_modalidade WHERE esporte_id=?::int"
                                + " AND acao='VINCULO_ARENA'",
                        String.valueOf(id)));
    }

    @Test
    void buscaPorNomeDoLocalOuModalidadeFuncionaSemDataEFiltraDisponibilidadePorTexto()
            throws Exception {
        var a = cenario(proprietario(), true);
        var b = cenario(proprietario(), true);
        String nome = nomeNovo();
        int id = ((Number) adicionar(a, nome, "Oferta local").get("id")).intValue();
        associar(a, id, 200);
        String termo = nome.toUpperCase(Locale.ROOT).replace("Ó", "O");
        var resultado =
                lista(
                        requisitar(
                                "GET",
                                "/catalogo/busca?termo=" + codificar(termo) + "&cidade=goiania",
                                null,
                                null,
                                200));
        assertEquals(List.of(a.arena()), resultado.stream().map(r -> r.get("id")).toList());
        assertTrue(resultado.getFirst().containsKey("fotoUrl"));
        var detalhes = obj(requisitar("GET", "/catalogo/arenas/" + a.arena(), null, null, 200));
        String nomeArena = ((String) detalhes.get("nome")).replace("Férias", "FERIAS");
        assertEquals(
                a.arena(),
                lista(
                                requisitar(
                                        "GET",
                                        "/catalogo/busca?termo=" + codificar(nomeArena),
                                        null,
                                        null,
                                        200))
                        .getFirst()
                        .get("id"));
        requisitar("GET", "/catalogo/busca?termo=", null, null, 400);
        assertTrue(
                lista(
                                requisitar(
                                        "GET",
                                        "/catalogo/busca?termo=" + codificar("' OR 1=1 --"),
                                        null,
                                        null,
                                        200))
                        .isEmpty());
        String inicio = inicio();
        String fim = java.time.OffsetDateTime.parse(inicio).plusHours(1).toInstant().toString();
        String busca =
                "/catalogo/quadras-disponiveis?latitude=-16.68&longitude=-49.25&inicio="
                        + codificar(inicio)
                        + "&fim="
                        + fim
                        + "&modalidade="
                        + codificar(termo);
        var livres = lista(requisitar("GET", busca, null, null, 200));
        assertEquals(List.of(a.quadra()), livres.stream().map(r -> r.get("quadraId")).toList());
        assertTrue(
                lista(requisitar("GET", busca + "&esporteId=" + b.esporte(), null, null, 200))
                        .isEmpty());
        requisitar(
                "POST", "/gestao/quadras/" + a.quadra() + "/pausar", a.gestor().token(), null, 204);
        assertTrue(
                lista(
                                requisitar(
                                        "GET",
                                        "/catalogo/busca?termo=" + codificar(termo),
                                        null,
                                        null,
                                        200))
                        .isEmpty());
        assertTrue(
                lista(
                                requisitar(
                                        "GET",
                                        "/catalogo/modalidades?nome=" + codificar(nome),
                                        null,
                                        null,
                                        200))
                        .isEmpty());
    }

    @Test
    void promoverParaGlobalPreservaReservasEPermiteUsoEmOutraArena() throws Exception {
        var a = cenario(proprietario(), true);
        var b = cenario(proprietario(), true);
        String nome = nomeNovo();
        int id = ((Number) adicionar(a, nome, "Local").get("id")).intValue();
        associar(a, id, 200);
        var criada =
                obj(
                        requisitar(
                                "POST",
                                "/gestao/arenas/" + a.arena() + "/reservas-presenciais",
                                a.gestor().token(),
                                Map.of(
                                        "quadraId",
                                        a.quadra(),
                                        "esporteId",
                                        id,
                                        "modoInicio",
                                        "AGENDADO",
                                        "inicio",
                                        inicio()),
                                201));
        String reserva = (String) ((Map<?, ?>) criada.get("reserva")).get("id");
        var antes =
                obj(
                        requisitar(
                                "GET",
                                "/gestao/reservas-presenciais/" + reserva,
                                a.gestor().token(),
                                null,
                                200));
        var global =
                obj(
                        requisitar(
                                "POST",
                                "/administracao/modalidades",
                                admin,
                                Map.of(
                                        "nome",
                                        nome.toUpperCase(Locale.ROOT),
                                        "descricao",
                                        "Descrição global do administrador"),
                                201));
        assertEquals(id, ((Number) global.get("id")).intValue());
        assertEquals("GLOBAL", global.get("abrangencia"));
        assertTrue(contem(lista(requisitar("GET", "/catalogo/esportes", null, null, 200)), id));
        assertTrue(
                contem(
                        lista(
                                requisitar(
                                        "GET",
                                        rota(b) + "?nome=" + codificar(nome),
                                        b.gestor().token(),
                                        null,
                                        200)),
                        id));
        associar(b, id, 200);
        assertEquals(
                antes,
                obj(
                        requisitar(
                                "GET",
                                "/gestao/reservas-presenciais/" + reserva,
                                a.gestor().token(),
                                null,
                                200)));
        assertEquals(
                1,
                contar(
                        "SELECT count(*) FROM reservas.ocupacoes_quadra WHERE reserva_id=?::uuid",
                        reserva));
        assertEquals(
                1,
                contar(
                        "SELECT count(*) FROM catalogo.eventos_modalidade WHERE esporte_id=?::int"
                                + " AND acao='PROMOCAO_GLOBAL'",
                        String.valueOf(id)));
        requisitar(
                "PUT",
                "/gestao/quadras/" + a.quadra(),
                a.gestor().token(),
                Map.of("nome", "Quadra de modalidades", "precoHora", 100, "esporteId", a.esporte()),
                409);
    }

    @Test
    void cadastrosConcorrentesNaoDuplicamModalidadeEConservamDescricoesPorArena() throws Exception {
        var a = cenario(proprietario(), false);
        var b = cenario(proprietario(), false);
        String nome = nomeNovo();
        Map<String, Object> primeira;
        Map<String, Object> segunda;
        try (var executor = Executors.newFixedThreadPool(2)) {
            var tarefaA = executor.submit(() -> adicionar(a, nome, "Arena A"));
            var tarefaB =
                    executor.submit(() -> adicionar(b, nome.toUpperCase(Locale.ROOT), "Arena B"));
            primeira = tarefaA.get(30, TimeUnit.SECONDS);
            segunda = tarefaB.get(30, TimeUnit.SECONDS);
        }
        int id = ((Number) primeira.get("id")).intValue();
        assertEquals(id, ((Number) segunda.get("id")).intValue());
        assertEquals("Arena A", primeira.get("descricao"));
        assertEquals("Arena B", segunda.get("descricao"));
        assertEquals(
                1,
                contar(
                        "SELECT count(*) FROM catalogo.esportes WHERE"
                            + " catalogo.juppi_normalizar_busca(nome)=catalogo.juppi_normalizar_busca(?)",
                        nome));
        assertEquals(
                2,
                contar(
                        "SELECT count(*) FROM catalogo.esportes_arenas WHERE esporte_id=?::int",
                        String.valueOf(id)));
    }

    @Test
    void interessesDoAtletaAceitamModalidadeLocalSomenteQuandoOferecidaPublicamente()
            throws Exception {
        var a = cenario(proprietario(), false);
        var atleta = atleta();
        String nome = nomeNovo();
        int id = ((Number) adicionar(a, nome, "Local").get("id")).intValue();
        associar(a, id, 200);
        long versao =
                ((Number)
                                obj(requisitar(
                                                "GET",
                                                "/usuarios/eu/atleta",
                                                atleta.token(),
                                                null,
                                                200))
                                        .get("versao"))
                        .longValue();
        var entrada = Map.of("esporteIds", List.of(id), "versao", versao);
        requisitar("PUT", "/usuarios/eu/atleta/interesses", atleta.token(), entrada, 400);
        publicar(a);
        var perfil =
                obj(
                        requisitar(
                                "PUT",
                                "/usuarios/eu/atleta/interesses",
                                atleta.token(),
                                entrada,
                                200));
        assertTrue(((List<?>) perfil.get("esporteIds")).contains(id));
        requisitar("GET", "/catalogo/modalidades?pagina=-1", null, null, 400);
        requisitar("GET", rota(a) + "?pagina=-1", a.gestor().token(), null, 400);
        requisitar("GET", "/administracao/modalidades?pagina=-1", admin, null, 400);
    }
}
