package com.Juppi.serve.integracao;

import static org.junit.jupiter.api.Assertions.*;

import com.Juppi.serve.identidade.dominio.EnviarRecuperacaoSenha;
import com.Juppi.serve.identidade.dominio.GeradorToken;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.context.annotation.Primary;
import org.springframework.jdbc.core.JdbcTemplate;

import java.net.URI;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.util.*;
import java.util.concurrent.*;

@SpringBootTest(
        webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT,
        properties = {
            "spring.config.name=application-integration",
            "juppi.admin.inicializar=false"
        })
@Import(IdentidadeMvpIntegrationTest.SimulacaoEmail.class)
class IdentidadeMvpIntegrationTest extends SuporteApiIntegration {
    @TestConfiguration
    static class SimulacaoEmail {
        @Bean
        @Primary
        EnvioMemoria envioMemoria() {
            return new EnvioMemoria();
        }
    }

    static class EnvioMemoria implements EnviarRecuperacaoSenha {
        final Map<String, String> tokens = new ConcurrentHashMap<>();
        volatile boolean falhar;

        public void enviar(String email, String token) {
            if (falhar) throw new IllegalStateException("Falha simulada sem segredo.");
            tokens.put(email, token);
        }
    }

    @Autowired EnvioMemoria email;
    @Autowired JdbcTemplate banco;
    @Autowired GeradorToken tokens;

    String solicitar(Conta a) throws Exception {
        var conhecida =
                requisitar(
                        "POST",
                        "/autenticacao/recuperar-senha",
                        null,
                        Map.of("email", a.email()),
                        202);
        var desconhecida =
                requisitar(
                        "POST",
                        "/autenticacao/recuperar-senha",
                        null,
                        Map.of("email", "inexistente-" + UUID.randomUUID() + "@juppi.invalid"),
                        202);
        assertEquals(conhecida.corpo(), desconhecida.corpo());
        assertFalse(conhecida.corpo().toString().contains(a.email()));
        return email.tokens.get(a.email());
    }

    @Test
    void recuperacaoUsaTokenUmaVezETrocaSenhaRevogandoSessoes() throws Exception {
        var a = atleta();
        String token = solicitar(a);
        assertNotNull(token);
        assertEquals(
                1,
                banco.queryForObject(
                        "SELECT count(*) FROM identidade.tokens_recuperacao_senha WHERE token_hash=?",
                        Integer.class,
                        tokens.hash(token)));
        requisitar(
                "POST",
                "/autenticacao/redefinir-senha",
                null,
                Map.of("token", token, "senha", "NovaSenhaRecuperada123!"),
                204);
        requisitar("GET", "/usuarios/eu", a.token(), null, 401);
        requisitar(
                "POST",
                "/autenticacao/login",
                null,
                Map.of("email", a.email(), "senha", senha),
                401);
        requisitar(
                "POST",
                "/autenticacao/login",
                null,
                Map.of("email", a.email(), "senha", "NovaSenhaRecuperada123!"),
                200);
        requisitar(
                "POST",
                "/autenticacao/redefinir-senha",
                null,
                Map.of("token", token, "senha", "OutraSenhaRecuperada123!"),
                400);
    }

    @Test
    void pedidoNovoRevogaTokenAnteriorEExpiracaoImpedeRedefinicao() throws Exception {
        var a = atleta();
        String anterior = solicitar(a);
        String atual = solicitar(a);
        requisitar(
                "POST",
                "/autenticacao/redefinir-senha",
                null,
                Map.of("token", anterior, "senha", "NovaSenhaRecuperada123!"),
                400);
        banco.update(
                "UPDATE identidade.tokens_recuperacao_senha SET criado_em=now()-interval '2 hours',expira_em=now()-interval '1 hour' WHERE token_hash=?",
                tokens.hash(atual));
        requisitar(
                "POST",
                "/autenticacao/redefinir-senha",
                null,
                Map.of("token", atual, "senha", "NovaSenhaRecuperada123!"),
                400);
    }

    @Test
    void duasRedefinicoesConcorrentesConsomemTokenUmaUnicaVez() throws Exception {
        var a = atleta();
        String token = solicitar(a);
        try (var executor = Executors.newFixedThreadPool(2)) {
            Callable<Integer> operacao =
                    () ->
                            bruto(
                                            "POST",
                                            "/autenticacao/redefinir-senha",
                                            null,
                                            Map.of(
                                                    "token",
                                                    token,
                                                    "senha",
                                                    "NovaSenhaConcorrente123!"))
                                    .status();
            var f1 = executor.submit(operacao);
            var f2 = executor.submit(operacao);
            assertEquals(
                    Set.of(204, 400),
                    Set.of(f1.get(15, TimeUnit.SECONDS), f2.get(15, TimeUnit.SECONDS)));
        }
    }

    @Test
    void falhaDeEnvioNaoExibeContaNemDeixaTokenAtivo() throws Exception {
        var a = atleta();
        email.falhar = true;
        try {
            requisitar(
                    "POST", "/autenticacao/recuperar-senha", null, Map.of("email", a.email()), 202);
            assertEquals(
                    1,
                    banco.queryForObject(
                            "SELECT count(*) FROM identidade.falhas_envio_recuperacao WHERE usuario_id=?::uuid",
                            Integer.class,
                            a.id()));
            assertEquals(
                    0,
                    banco.queryForObject(
                            "SELECT count(*) FROM identidade.tokens_recuperacao_senha WHERE usuario_id=?::uuid AND utilizado_em IS NULL AND revogado_em IS NULL",
                            Integer.class,
                            a.id()));
        } finally {
            email.falhar = false;
        }
    }

    @Test
    void interessesPertencemAoTitularRespeitamVersaoECatalogo() throws Exception {
        var a = atleta();
        var outro = atleta();
        var modalidades = lista(requisitar("GET", "/catalogo/esportes", null, null, 200));
        int esporte = ((Number) modalidades.getFirst().get("id")).intValue();
        var r =
                obj(
                        requisitar(
                                "PUT",
                                "/usuarios/eu/atleta/interesses",
                                a.token(),
                                Map.of("esporteIds", List.of(esporte), "versao", 0),
                                200));
        assertEquals(List.of(esporte), r.get("esporteIds"));
        assertEquals(1, ((Number) r.get("versao")).intValue());
        assertEquals(
                List.of(),
                obj(requisitar("GET", "/usuarios/eu/atleta", outro.token(), null, 200))
                        .get("esporteIds"));
        requisitar(
                "PUT",
                "/usuarios/eu/atleta/interesses",
                a.token(),
                Map.of("esporteIds", List.of(), "versao", 0),
                409);
        requisitar(
                "PUT",
                "/usuarios/eu/atleta/interesses",
                a.token(),
                Map.of("esporteIds", List.of(99999999), "versao", 1),
                400);
        requisitar(
                "PUT",
                "/usuarios/eu/atleta/interesses",
                a.token(),
                Map.of("esporteIds", List.of(esporte, esporte), "versao", 1),
                400);
        requisitar(
                "PUT",
                "/usuarios/eu/atleta/interesses",
                proprietario().token(),
                Map.of("esporteIds", List.of(esporte), "versao", 0),
                403);
    }

    HttpResponse<byte[]> arquivo(Conta a, String metodo, byte[] conteudo, String tipo, long versao)
            throws Exception {
        var pedido =
                HttpRequest.newBuilder(
                                URI.create(
                                        "http://127.0.0.1:"
                                                + porta
                                                + "/api/v1/usuarios/eu/atleta/foto?versao="
                                                + versao))
                        .header("Authorization", "Bearer " + a.token());
        if (conteudo == null) pedido.method(metodo, HttpRequest.BodyPublishers.noBody());
        else {
            String limite = "juppi-teste-foto";
            byte[] inicio =
                    ("--"
                                    + limite
                                    + "\r\nContent-Disposition: form-data; name=\"foto\"; filename=\"foto.png\"\r\nContent-Type: "
                                    + tipo
                                    + "\r\n\r\n")
                            .getBytes(StandardCharsets.UTF_8);
            byte[] fim = ("\r\n--" + limite + "--\r\n").getBytes(StandardCharsets.UTF_8);
            var corpo = new byte[inicio.length + conteudo.length + fim.length];
            System.arraycopy(inicio, 0, corpo, 0, inicio.length);
            System.arraycopy(conteudo, 0, corpo, inicio.length, conteudo.length);
            System.arraycopy(fim, 0, corpo, inicio.length + conteudo.length, fim.length);
            pedido.header("Content-Type", "multipart/form-data; boundary=" + limite)
                    .method(metodo, HttpRequest.BodyPublishers.ofByteArray(corpo));
        }
        return cliente.send(pedido.build(), HttpResponse.BodyHandlers.ofByteArray());
    }

    @Test
    void fotoPodeSerEnviadaConsultadaERemovidaSemAcessoDeTerceiros() throws Exception {
        var a = atleta();
        var outro = atleta();
        byte[] png =
                Base64.getDecoder()
                        .decode(
                                "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aV1kAAAAASUVORK5CYII=");
        assertEquals(200, arquivo(a, "PUT", png, "image/png", 0).statusCode());
        var leitura = arquivo(a, "GET", null, null, 1);
        assertEquals(200, leitura.statusCode());
        assertArrayEquals(png, leitura.body());
        assertEquals("image/png", leitura.headers().firstValue("content-type").orElseThrow());
        assertEquals(404, arquivo(outro, "GET", null, null, 0).statusCode());
        assertEquals(
                400,
                arquivo(a, "PUT", "<svg/>".getBytes(StandardCharsets.UTF_8), "image/png", 1)
                        .statusCode());
        assertEquals(409, arquivo(a, "DELETE", null, null, 0).statusCode());
        assertEquals(200, arquivo(a, "DELETE", null, null, 1).statusCode());
        assertEquals(404, arquivo(a, "GET", null, null, 2).statusCode());
    }
}
