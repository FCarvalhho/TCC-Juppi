package com.Juppi.serve.financeiro.infraestrutura.asaas;

import com.Juppi.serve.financeiro.dominio.CheckoutProvedor;
import com.Juppi.serve.financeiro.dominio.CheckoutReserva;
import com.Juppi.serve.financeiro.dominio.CobrancaProvedor;
import com.Juppi.serve.financeiro.dominio.FalhaProvedor;
import com.Juppi.serve.financeiro.dominio.GatewayPagamento;
import com.Juppi.serve.financeiro.dominio.MetodoPagamentoOnline;
import com.Juppi.serve.financeiro.dominio.PoliticaPagamentoOnline;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Clock;
import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Set;

/** Cliente restrito ao Sandbox; não coleta nem armazena dados de cartão. */
public final class AsaasSandboxGateway implements GatewayPagamento {
    private static final URI SANDBOX = URI.create("https://api-sandbox.asaas.com/v3/");
    // O Asaas limita name a 30 caracteres; a identificação fica em externalReference.
    private static final String NOME_ITEM_CHECKOUT = "Reserva Juppi";
    private static final String DESCRICAO_ITEM_CHECKOUT = "Locação de espaço esportivo";
    private final HttpClient http;
    private final URI base;
    private final String chave;
    private final String retorno;
    private final boolean habilitado;
    private final JsonMapper json;
    private final Clock relogio;
    private final PoliticaPagamentoOnline politica = new PoliticaPagamentoOnline();

    public AsaasSandboxGateway(
            boolean habilitado, String chave, String retorno, JsonMapper json, Clock relogio) {
        this(
                HttpClient.newBuilder()
                        .connectTimeout(Duration.ofSeconds(5))
                        .followRedirects(HttpClient.Redirect.NEVER)
                        .build(),
                SANDBOX,
                habilitado,
                chave,
                retorno,
                json,
                relogio);
    }

    // Visibilidade de pacote: testes de contrato usam um servidor HTTP local, sem credenciais
    // reais.
    AsaasSandboxGateway(
            HttpClient http,
            URI base,
            boolean habilitado,
            String chave,
            String retorno,
            JsonMapper json,
            Clock relogio) {
        this.http = http;
        this.base = base;
        this.habilitado = habilitado;
        this.chave = chave == null ? "" : chave;
        URI destino = URI.create(retorno);
        if (!Set.of("http", "https").contains(destino.getScheme())
                || destino.getHost() == null
                || destino.getQuery() != null
                || destino.getFragment() != null)
            throw new IllegalArgumentException("URL de retorno de pagamentos inválida.");
        this.retorno = retorno.replaceAll("/+$", "");
        this.json = json;
        this.relogio = relogio;
    }

    @Override
    public boolean disponivel() {
        return habilitado && !chave.isBlank();
    }

    private record Callback(String successUrl, String cancelUrl, String expiredUrl) {}

    private record Item(
            String name, String description, int quantity, java.math.BigDecimal value) {}

    private record Criacao(
            List<String> billingTypes,
            List<String> chargeTypes,
            int minutesToExpire,
            String externalReference,
            Callback callback,
            List<Item> items) {}

    @Override
    public CheckoutProvedor criarCheckout(CheckoutReserva c) {
        var inicioDaChamada = relogio.instant();
        int minutos;
        try {
            minutos = politica.minutosCheckout(relogio.instant(), c.expiraEm());
        } catch (com.Juppi.serve.comum.dominio.FalhaNegocio erro) {
            throw new FalhaProvedor(false);
        }
        var callback =
                new Callback(
                        retorno + "/pagamento/retorno?checkout=" + c.id(),
                        retorno + "/pagamento/retorno?checkout=" + c.id(),
                        retorno + "/pagamento/retorno?checkout=" + c.id());
        var pedido =
                new Criacao(
                        List.of(c.metodo() == MetodoPagamentoOnline.PIX ? "PIX" : "CREDIT_CARD"),
                        List.of("DETACHED"),
                        minutos,
                        c.id().toString(),
                        callback,
                        List.of(
                                new Item(
                                        NOME_ITEM_CHECKOUT,
                                        DESCRICAO_ITEM_CHECKOUT,
                                        1,
                                        c.reserva().precoTotal())));
        JsonNode resposta = requisitar("POST", "checkouts", pedido);
        String id = identificador(texto(resposta, "id"));
        return new CheckoutProvedor(
                id,
                "https://sandbox.asaas.com/checkoutSession/show?id=" + id,
                inicioDaChamada.plusSeconds(minutos * 60L));
    }

    @Override
    public List<CobrancaProvedor> listarCobrancas(String checkout) {
        String id = identificador(checkout);
        List<CobrancaProvedor> cobrancas = new ArrayList<>();
        for (int pagina = 0; pagina < 10; pagina++) {
            var r =
                    requisitar(
                            "GET",
                            "payments?checkoutSession="
                                    + id
                                    + "&limit=100&offset="
                                    + (pagina * 100),
                            null);
            JsonNode dados = r.get("data");
            if (dados == null || !dados.isArray()) throw new FalhaProvedor(true);
            for (JsonNode p : dados) cobrancas.add(cobranca(p));
            if (!r.path("hasMore").asBoolean(false)) return List.copyOf(cobrancas);
        }
        throw new FalhaProvedor(true);
    }

    @Override
    public CobrancaProvedor consultarCobranca(String id) {
        return cobranca(requisitar("GET", "payments/" + identificador(id), null));
    }

    @Override
    public CobrancaProvedor reembolsarIntegralmente(String id) {
        return cobranca(requisitar("POST", "payments/" + identificador(id) + "/refund", Map.of()));
    }

    @Override
    public CobrancaProvedor reembolsar(String id, java.math.BigDecimal valor) {
        if (valor == null || valor.signum() <= 0 || valor.scale() > 2)
            throw new FalhaProvedor(false);
        return cobranca(
                requisitar(
                        "POST",
                        "payments/" + identificador(id) + "/refund",
                        Map.of("value", valor)));
    }

    @Override
    public void cancelarCheckout(String id) {
        requisitar("POST", "checkouts/" + identificador(id) + "/cancel", Map.of());
    }

    private CobrancaProvedor cobranca(JsonNode p) {
        String tipo = texto(p, "billingType");
        MetodoPagamentoOnline metodo =
                "PIX".equals(tipo)
                        ? MetodoPagamentoOnline.PIX
                        : "CREDIT_CARD".equals(tipo) ? MetodoPagamentoOnline.CARTAO_CREDITO : null;
        JsonNode valor = p.get("value");
        if (valor == null || !valor.isNumber()) throw new FalhaProvedor(true);
        String checkout = texto(p, "checkoutSession");
        if (p.path("checkoutSession").isObject()) checkout = texto(p.path("checkoutSession"), "id");
        var bruto = valor.decimalValue().setScale(2, java.math.RoundingMode.UNNECESSARY);
        var estornos = new ArrayList<com.Juppi.serve.financeiro.dominio.EstornoProvedor>();
        var devolucoes = p.get("refunds");
        if (devolucoes != null && !devolucoes.isNull()) {
            if (!devolucoes.isArray()) throw new FalhaProvedor(true);
            for (var e : devolucoes) {
                if (!e.path("value").isNumber()
                        || !Set.of("PENDING", "CANCELLED", "DONE").contains(texto(e, "status")))
                    throw new FalhaProvedor(true);
                var v =
                        e.path("value")
                                .decimalValue()
                                .setScale(2, java.math.RoundingMode.UNNECESSARY);
                if (v.signum() <= 0) throw new FalhaProvedor(true);
                estornos.add(
                        new com.Juppi.serve.financeiro.dominio.EstornoProvedor(
                                texto(e, "dateCreated"), v, texto(e, "status")));
            }
        }
        return new CobrancaProvedor(
                identificador(texto(p, "id")),
                checkout,
                texto(p, "externalReference"),
                bruto,
                metodo,
                texto(p, "status"),
                estornos);
    }

    private JsonNode requisitar(String metodo, String caminho, Object corpo) {
        if (!disponivel()) throw new FalhaProvedor(false);
        try {
            var request =
                    HttpRequest.newBuilder(base.resolve(caminho))
                            .timeout(Duration.ofSeconds(10))
                            .header("access_token", chave)
                            .header("User-Agent", "Juppi-MVP/1.0")
                            .header("Accept", "application/json");
            if (corpo == null) request.GET();
            else
                request.header("Content-Type", "application/json")
                        .method(
                                metodo,
                                HttpRequest.BodyPublishers.ofString(
                                        json.writeValueAsString(corpo)));
            var resposta = http.send(request.build(), HttpResponse.BodyHandlers.ofString());
            int status = resposta.statusCode();
            if (status < 200 || status >= 300)
                throw new FalhaProvedor(status >= 500 || status == 408);
            if (resposta.body().length() > 1_000_000) throw new FalhaProvedor(true);
            return resposta.body().isBlank()
                    ? json.createObjectNode()
                    : json.readTree(resposta.body());
        } catch (InterruptedException erro) {
            Thread.currentThread().interrupt();
            throw new FalhaProvedor(true);
        } catch (IOException erro) {
            throw new FalhaProvedor(true);
        } catch (FalhaProvedor erro) {
            throw erro;
        } catch (RuntimeException erro) {
            throw new FalhaProvedor(true);
        }
    }

    private static String texto(JsonNode n, String campo) {
        JsonNode valor = n.get(campo);
        return valor == null || valor.isNull() ? null : valor.isString() ? valor.asString() : null;
    }

    private static String identificador(String id) {
        if (id == null || !id.matches("[A-Za-z0-9_-]{1,150}")) throw new FalhaProvedor(true);
        return id;
    }
}
