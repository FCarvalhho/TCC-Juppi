package com.Juppi.serve.integracao;

import static org.junit.jupiter.api.Assertions.*;

import com.Juppi.serve.catalogo.dominio.FotoCatalogo;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;

import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.net.URI;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.sql.SQLException;
import java.time.Duration;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import javax.imageio.ImageIO;

@SpringBootTest(
        webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT,
        properties = {
            "spring.config.name=application-integration",
            "juppi.admin.inicializar=false",
            "juppi.pagamentos.habilitado=false"
        })
class FotosCatalogoIntegrationTest extends SuporteApiIntegration {
    record Cenario(Conta gestor, String arena, String quadra, int esporte, String inicio) {}

    private Cenario cenario(boolean publicar) throws Exception {
        var gestor = proprietario();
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
                                                "Arena foto " + UUID.randomUUID(),
                                                "endereco",
                                                "Endereço de teste",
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
                                                "Quadra de teste",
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
        if (publicar) publicar(gestor, arena);
        return new Cenario(
                gestor,
                arena,
                quadra,
                esporte,
                LocalDate.now(ZoneId.of("America/Sao_Paulo")).plusDays(2) + "T14:00:00-03:00");
    }

    private void publicar(Conta gestor, String arena) throws Exception {
        requisitar(
                "POST",
                "/administracao/proprietarios/" + gestor.id() + "/aprovar",
                admin,
                null,
                204);
        requisitar("POST", "/administracao/arenas/" + arena + "/aprovar", admin, null, 204);
    }

    private byte[] imagem(String formato, int cor, int largura) throws Exception {
        var imagem = new BufferedImage(largura, 2, BufferedImage.TYPE_INT_RGB);
        imagem.setRGB(0, 0, cor);
        var saida = new ByteArrayOutputStream();
        assertTrue(ImageIO.write(imagem, formato, saida));
        return saida.toByteArray();
    }

    private HttpResponse<byte[]> enviar(
            String rota, String token, byte[] conteudo, String tipo, int status) throws Exception {
        String limite = "juppi-foto-" + UUID.randomUUID();
        var corpo = new ByteArrayOutputStream();
        corpo.write(
                ("--"
                                + limite
                                + "\r\n"
                                + "Content-Disposition: form-data; name=\"foto\";"
                                + " filename=\"foto.png\"\r\n"
                                + "Content-Type: "
                                + tipo
                                + "\r\n\r\n")
                        .getBytes(StandardCharsets.US_ASCII));
        corpo.write(conteudo);
        corpo.write(("\r\n--" + limite + "--\r\n").getBytes(StandardCharsets.US_ASCII));
        var pedido =
                HttpRequest.newBuilder(URI.create("http://127.0.0.1:" + porta + "/api/v1" + rota))
                        .timeout(Duration.ofSeconds(20))
                        .header("Content-Type", "multipart/form-data; boundary=" + limite);
        if (token != null) pedido.header("Authorization", "Bearer " + token);
        var resposta =
                cliente.send(
                        pedido.PUT(HttpRequest.BodyPublishers.ofByteArray(corpo.toByteArray()))
                                .build(),
                        HttpResponse.BodyHandlers.ofByteArray());
        assertEquals(
                status,
                resposta.statusCode(),
                rota
                        + " "
                        + (status == 200
                                ? ""
                                : new String(resposta.body(), StandardCharsets.UTF_8)));
        return resposta;
    }

    private HttpResponse<byte[]> baixar(String rota, String token, int status) throws Exception {
        var pedido =
                HttpRequest.newBuilder(URI.create("http://127.0.0.1:" + porta + "/api/v1" + rota))
                        .GET();
        if (token != null) pedido.header("Authorization", "Bearer " + token);
        var resposta = cliente.send(pedido.build(), HttpResponse.BodyHandlers.ofByteArray());
        assertEquals(status, resposta.statusCode(), rota);
        return resposta;
    }

    @SuppressWarnings("unchecked")
    private Map<String, Object> json(HttpResponse<byte[]> resposta) throws Exception {
        return json.readValue(resposta.body(), Map.class);
    }

    private Map<String, Object> arena(Cenario c) throws Exception {
        return obj(requisitar("GET", "/gestao/arenas/" + c.arena(), c.gestor().token(), null, 200));
    }

    private List<Map<String, Object>> buscar(Cenario c) throws Exception {
        String fim = java.time.OffsetDateTime.parse(c.inicio()).plusHours(1).toInstant().toString();
        String inicio = java.time.OffsetDateTime.parse(c.inicio()).toInstant().toString();
        return lista(
                requisitar(
                        "GET",
                        "/catalogo/quadras-disponiveis?latitude=-16.68&longitude=-49.25&inicio="
                                + inicio
                                + "&fim="
                                + fim,
                        null,
                        null,
                        200));
    }

    private Map<String, Object> encontrada(Cenario c) throws Exception {
        return buscar(c).stream()
                .filter(q -> c.quadra().equals(q.get("quadraId")))
                .findFirst()
                .orElseThrow();
    }

    @Test
    void fotosFuncionamNoCadastroGestaoCatalogoEBuscaSemAlterarContratosAnteriores()
            throws Exception {
        var c = cenario(false);
        byte[] png = imagem("png", 0x33AA55, 2);
        byte[] jpeg = imagem("jpeg", 0xAA5533, 2);
        String fotoArena = "/gestao/arenas/" + c.arena() + "/foto";
        String publicaArena = "/catalogo/arenas/" + c.arena() + "/foto";
        String fotoQuadra = "/gestao/quadras/" + c.quadra() + "/foto";
        String publicaQuadra = "/catalogo/quadras/" + c.quadra() + "/foto";
        assertNull(arena(c).get("fotoUrl"));
        var envio = json(enviar(fotoArena, c.gestor().token(), png, "image/png", 200));
        assertEquals(1L, ((Number) envio.get("versaoFoto")).longValue());
        assertTrue(((String) envio.get("fotoUrl")).startsWith("/api/v1" + publicaArena));
        assertArrayEquals(png, baixar(fotoArena, c.gestor().token(), 200).body());
        baixar(publicaArena, null, 404);
        assertNotNull(arena(c).get("fotoUrl"));

        publicar(c.gestor(), c.arena());
        var publica = baixar(publicaArena, null, 200);
        assertArrayEquals(png, publica.body());
        assertEquals("image/png", publica.headers().firstValue("Content-Type").orElseThrow());
        assertTrue(
                publica.headers().firstValue("Cache-Control").orElseThrow().contains("no-store"));
        assertEquals(envio.get("fotoUrl"), encontrada(c).get("fotoUrl"));

        var enviadaQuadra = json(enviar(fotoQuadra, c.gestor().token(), jpeg, "image/jpeg", 200));
        assertArrayEquals(jpeg, baixar(publicaQuadra, null, 200).body());
        assertEquals(enviadaQuadra.get("fotoUrl"), encontrada(c).get("fotoUrl"));
        var quadras =
                lista(
                        requisitar(
                                "GET",
                                "/catalogo/arenas/" + c.arena() + "/quadras",
                                null,
                                null,
                                200));
        assertEquals(enviadaQuadra.get("fotoUrl"), quadras.getFirst().get("fotoUrl"));
        assertEquals(100, ((Number) quadras.getFirst().get("precoHora")).intValue());
        assertFalse(quadras.getFirst().containsKey("foto_conteudo"));

        var substituida =
                json(
                        enviar(
                                fotoArena,
                                c.gestor().token(),
                                imagem("png", 0x112233, 2),
                                "image/png",
                                200));
        assertNotEquals(envio.get("fotoUrl"), substituida.get("fotoUrl"));
        assertEquals(2L, ((Number) substituida.get("versaoFoto")).longValue());
        requisitar("DELETE", fotoQuadra, c.gestor().token(), null, 204);
        baixar(publicaQuadra, null, 404);
        assertEquals(substituida.get("fotoUrl"), encontrada(c).get("fotoUrl"));
        requisitar("DELETE", fotoQuadra, c.gestor().token(), null, 204);
        requisitar("DELETE", fotoArena, c.gestor().token(), null, 204);
        assertNull(arena(c).get("fotoUrl"));
        assertNull(encontrada(c).get("fotoUrl"));
        var reenviada = json(enviar(fotoArena, c.gestor().token(), png, "image/png", 200));
        assertTrue(((Number) reenviada.get("versaoFoto")).longValue() > 2);
    }

    @Test
    void somenteTitularPodeAdministrarFotoENaoVazaImagemDeRecursoPrivado() throws Exception {
        var c = cenario(false);
        var estranho = proprietario();
        var atleta = atleta();
        byte[] png = imagem("png", 0x123456, 2);
        for (String rota :
                List.of(
                        "/gestao/arenas/" + c.arena() + "/foto",
                        "/gestao/quadras/" + c.quadra() + "/foto")) {
            enviar(rota, null, png, "image/png", 401);
            enviar(rota, atleta.token(), png, "image/png", 403);
            enviar(rota, estranho.token(), png, "image/png", 404);
            enviar(rota, c.gestor().token(), png, "image/png", 200);
            baixar(rota, null, 401);
            baixar(rota, estranho.token(), 404);
            requisitar("DELETE", rota, estranho.token(), null, 404);
            assertArrayEquals(png, baixar(rota, c.gestor().token(), 200).body());
        }
        baixar("/catalogo/arenas/" + c.arena() + "/foto", null, 404);
        baixar("/catalogo/quadras/" + c.quadra() + "/foto", null, 404);
    }

    @Test
    void conteudoInvalidoNaoSubstituiFotoESqlProtegeMetadadosIncompletos() throws Exception {
        var c = cenario(true);
        String rota = "/gestao/quadras/" + c.quadra() + "/foto";
        byte[] png = imagem("png", 0x123456, 2);
        enviar(rota, c.gestor().token(), png, "image/png", 200);
        enviar(rota, c.gestor().token(), new byte[0], "image/png", 400);
        enviar(rota, c.gestor().token(), new byte[] {1, 2, 3}, "image/png", 400);
        enviar(rota, c.gestor().token(), png, "image/jpeg", 400);
        enviar(rota, c.gestor().token(), png, "image/svg+xml", 400);
        enviar(rota, c.gestor().token(), imagem("png", 0, 4097), "image/png", 400);
        enviar(
                rota,
                c.gestor().token(),
                Arrays.copyOf(png, FotoCatalogo.LIMITE_BYTES + 1),
                "image/png",
                400);
        assertArrayEquals(png, baixar(rota, c.gestor().token(), 200).body());
        // O limite exato também funciona pela camada multipart do servidor.
        byte[] limite = Arrays.copyOf(png, FotoCatalogo.LIMITE_BYTES);
        enviar(rota, c.gestor().token(), limite, "image/png", 200);
        assertArrayEquals(limite, baixar(rota, c.gestor().token(), 200).body());
        try (var conexao = dados.getConnection();
                var comando =
                        conexao.prepareStatement(
                                "UPDATE catalogo.quadras SET foto_tipo=NULL WHERE id=?::uuid")) {
            comando.setString(1, c.quadra());
            assertEquals(
                    "23514",
                    assertThrows(SQLException.class, comando::executeUpdate).getSQLState());
        }
        assertArrayEquals(limite, baixar(rota, c.gestor().token(), 200).body());
    }

    @Test
    void pausaExclusaoENovaAprovacaoRetiramFotoPublicaMasPreservamArquivoNaGestao()
            throws Exception {
        var c = cenario(true);
        byte[] png = imagem("png", 0x123456, 2);
        String arenaGestao = "/gestao/arenas/" + c.arena();
        String quadraGestao = "/gestao/quadras/" + c.quadra();
        String arenaPublica = "/catalogo/arenas/" + c.arena() + "/foto";
        String quadraPublica = "/catalogo/quadras/" + c.quadra() + "/foto";
        enviar(arenaGestao + "/foto", c.gestor().token(), png, "image/png", 200);
        enviar(quadraGestao + "/foto", c.gestor().token(), png, "image/png", 200);
        requisitar("POST", quadraGestao + "/pausar", c.gestor().token(), null, 204);
        baixar(quadraPublica, null, 404);
        baixar(arenaPublica, null, 200);
        baixar(quadraGestao + "/foto", c.gestor().token(), 200);
        requisitar("POST", quadraGestao + "/reativar", c.gestor().token(), null, 204);
        requisitar("POST", arenaGestao + "/pausar", c.gestor().token(), null, 204);
        baixar(arenaPublica, null, 404);
        baixar(quadraPublica, null, 404);
        baixar(arenaGestao + "/foto", c.gestor().token(), 200);
        requisitar("POST", arenaGestao + "/reativar", c.gestor().token(), null, 204);
        baixar(quadraPublica, null, 200);
        requisitar(
                "PUT",
                arenaGestao,
                c.gestor().token(),
                Map.of(
                        "nome",
                        "Nome alterado para reanálise",
                        "endereco",
                        "Endereço de teste",
                        "cidade",
                        "Goiânia",
                        "estado",
                        "GO",
                        "latitude",
                        -16.68,
                        "longitude",
                        -49.25),
                200);
        baixar(arenaPublica, null, 404);
        baixar(quadraPublica, null, 404);
        baixar(quadraGestao + "/foto", c.gestor().token(), 200);
        requisitar("POST", "/administracao/arenas/" + c.arena() + "/aprovar", admin, null, 204);
        baixar(arenaPublica, null, 200);
        requisitar("DELETE", quadraGestao, c.gestor().token(), null, 204);
        baixar(quadraPublica, null, 404);
        baixar(quadraGestao + "/foto", c.gestor().token(), 404);
        requisitar("DELETE", arenaGestao, c.gestor().token(), null, 204);
        baixar(arenaPublica, null, 404);
    }

    @Test
    void fotoNaoMudaPrecoPublicacaoReservaOuBloqueioExistentes() throws Exception {
        var c = cenario(true);
        var reserva =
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
        String idReserva = (String) ((Map<?, ?>) reserva.get("reserva")).get("id");
        var antes =
                obj(
                        requisitar(
                                "GET",
                                "/gestao/reservas-presenciais/" + idReserva,
                                c.gestor().token(),
                                null,
                                200));
        byte[] png = imagem("png", 0x123456, 2);
        enviar("/gestao/arenas/" + c.arena() + "/foto", c.gestor().token(), png, "image/png", 200);
        enviar(
                "/gestao/quadras/" + c.quadra() + "/foto",
                c.gestor().token(),
                png,
                "image/png",
                200);
        var depois =
                obj(
                        requisitar(
                                "GET",
                                "/gestao/reservas-presenciais/" + idReserva,
                                c.gestor().token(),
                                null,
                                200));
        assertEquals(antes, depois);
        assertEquals("PUBLICADA", arena(c).get("situacao"));
        assertEquals(
                1,
                contar(
                        "SELECT count(*) FROM reservas.ocupacoes_quadra WHERE reserva_id=?::uuid",
                        idReserva));
        assertEquals(
                2,
                contar(
                        "SELECT count(*) FROM catalogo.eventos_catalogo WHERE usuario_id=?::uuid"
                            + " AND campos_alterados=ARRAY['fotoPrincipal']::text[]",
                        c.gestor().id()));
        assertTrue(buscar(c).stream().noneMatch(q -> c.quadra().equals(q.get("quadraId"))));
    }
}
