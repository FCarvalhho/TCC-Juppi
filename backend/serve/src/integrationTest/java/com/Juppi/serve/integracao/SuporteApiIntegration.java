package com.Juppi.serve.integracao;

import static org.junit.jupiter.api.Assertions.assertEquals;

import com.Juppi.serve.administracao.aplicacao.InicializarAdministrador;
import com.Juppi.serve.reservas.aplicacao.ExpirarReservas;

import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.TestInstance;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;

import tools.jackson.databind.json.JsonMapper;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import javax.sql.DataSource;

@TestInstance(TestInstance.Lifecycle.PER_CLASS)
abstract class SuporteApiIntegration {

    @DynamicPropertySource
    static void propriedades(DynamicPropertyRegistry propriedades) {
        String url = BancoTeste.url("JUPPI_TEST_JDBC_URL", "juppi_test_");
        propriedades.add("spring.datasource.url", () -> url);
        propriedades.add("spring.datasource.username", BancoTeste::usuario);
        propriedades.add("spring.datasource.password", BancoTeste::senha);
    }

    @Autowired InicializarAdministrador inicializarAdministrador;
    @Autowired DataSource dados;
    @Autowired ExpirarReservas expiracao;

    @Value("${local.server.port}")
    int porta;

    protected final HttpClient cliente =
            HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5)).build();
    protected final JsonMapper json = JsonMapper.builder().findAndAddModules().build();
    protected final String prefixo = "ref-" + UUID.randomUUID().toString().substring(0, 8);
    protected final String senha = "SenhaApenasParaTeste123!";
    protected String admin;

    record Resposta(int status, Object corpo) {}

    record Conta(String id, String token, String email, String cpf) {}

    @BeforeAll
    void administrador() throws Exception {
        String email = "admin-integracao@juppi.invalid";
        inicializarAdministrador.inicializar(email, senha);
        admin =
                (String)
                        obj(requisitar(
                                        "POST",
                                        "/autenticacao/login",
                                        null,
                                        Map.of("email", email, "senha", senha),
                                        200))
                                .get("token");
    }

    protected Resposta bruto(String metodo, String rota, String token, Object corpo)
            throws Exception {
        return bruto(metodo, rota, token, corpo, Map.of());
    }

    protected Resposta bruto(
            String metodo, String rota, String token, Object corpo, Map<String, String> cabecalhos)
            throws Exception {
        var pedido =
                HttpRequest.newBuilder(URI.create("http://127.0.0.1:" + porta + "/api/v1" + rota))
                        .timeout(Duration.ofSeconds(15));
        cabecalhos.forEach(pedido::header);
        if (token != null) pedido.header("Authorization", "Bearer " + token);
        if (corpo != null) pedido.header("Content-Type", "application/json");
        pedido.method(
                metodo,
                corpo == null
                        ? HttpRequest.BodyPublishers.noBody()
                        : HttpRequest.BodyPublishers.ofString(json.writeValueAsString(corpo)));
        var resposta = cliente.send(pedido.build(), HttpResponse.BodyHandlers.ofString());
        return new Resposta(
                resposta.statusCode(),
                resposta.body().isBlank() ? null : json.readValue(resposta.body(), Object.class));
    }

    protected Resposta requisitar(
            String metodo, String rota, String token, Object corpo, int esperado) throws Exception {
        Resposta resposta = bruto(metodo, rota, token, corpo);
        assertEquals(esperado, resposta.status(), metodo + " " + rota + " " + resposta.corpo());
        return resposta;
    }

    @SuppressWarnings("unchecked")
    protected Map<String, Object> obj(Resposta resposta) {
        return (Map<String, Object>) resposta.corpo();
    }

    @SuppressWarnings("unchecked")
    protected List<Map<String, Object>> lista(Resposta resposta) {
        return (List<Map<String, Object>>) resposta.corpo();
    }

    protected Conta atleta() throws Exception {
        String email = prefixo + "-" + UUID.randomUUID() + "@juppi.invalid";
        String cpf =
                String.format(
                        "%011d",
                        Math.floorMod(UUID.randomUUID().getMostSignificantBits(), 100000000000L));
        var cadastro =
                obj(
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
                                        "Atleta de teste",
                                        "cpf",
                                        cpf,
                                        "dataNascimento",
                                        "2000-01-01"),
                                201));
        var acesso =
                obj(
                        requisitar(
                                "POST",
                                "/autenticacao/login",
                                null,
                                Map.of("email", email, "senha", senha),
                                200));
        return new Conta(
                (String) cadastro.get("usuarioId"), (String) acesso.get("token"), email, cpf);
    }

    protected Conta proprietario() throws Exception {
        String email = prefixo + "-" + UUID.randomUUID() + "@juppi.invalid";
        String documento =
                String.format(
                        "%011d",
                        Math.floorMod(UUID.randomUUID().getMostSignificantBits(), 100000000000L));
        var cadastro =
                obj(
                        requisitar(
                                "POST",
                                "/autenticacao/cadastro-proprietario",
                                null,
                                Map.of(
                                        "email",
                                        email,
                                        "senha",
                                        senha,
                                        "razaoSocial",
                                        "Gestor de teste",
                                        "tipoDocumento",
                                        "CPF",
                                        "numeroDocumento",
                                        documento),
                                201));
        var acesso =
                obj(
                        requisitar(
                                "POST",
                                "/autenticacao/login",
                                null,
                                Map.of("email", email, "senha", senha),
                                200));
        return new Conta(
                (String) cadastro.get("usuarioId"), (String) acesso.get("token"), email, documento);
    }

    protected long contar(String sql, String... argumentos) throws Exception {
        try (var conexao = dados.getConnection();
                var comando = conexao.prepareStatement(sql)) {
            for (int i = 0; i < argumentos.length; i++) comando.setString(i + 1, argumentos[i]);
            try (var resultado = comando.executeQuery()) {
                resultado.next();
                return resultado.getLong(1);
            }
        }
    }

    protected String gravarDiretamente(String reserva) throws Exception {
        try (var conexao = dados.getConnection();
                var comando =
                        conexao.prepareStatement(
                                "UPDATE reservas.reservas SET status='CONFIRMADA' WHERE"
                                        + " id=?::uuid")) {
            comando.setString(1, reserva);
            comando.executeUpdate();
            return "CONFIRMADA";
        } catch (java.sql.SQLException erro) {
            return erro.getSQLState();
        }
    }

    protected String solicitar(
            Conta atleta, String quadra, int esporte, String inicio, int esperado)
            throws Exception {
        var resposta =
                requisitar(
                        "POST",
                        "/reservas",
                        atleta.token(),
                        Map.of(
                                "quadraId",
                                quadra,
                                "esporteId",
                                esporte,
                                "inicio",
                                inicio,
                                "precoTotal",
                                0.01),
                        esperado);
        return esperado == 201 ? (String) obj(resposta).get("id") : null;
    }
}
