package com.Juppi.serve.catalogo.infraestrutura;

import com.Juppi.serve.catalogo.dominio.ConsultarCoordenadas;
import com.Juppi.serve.catalogo.dominio.EnderecoGeocodificado;
import com.Juppi.serve.comum.dominio.CodigoErro;
import com.Juppi.serve.comum.dominio.FalhaNegocio;

import tools.jackson.databind.json.JsonMapper;

import java.math.BigDecimal;
import java.net.URI;
import java.net.URLEncoder;
import java.net.http.*;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.ZoneId;
import java.util.*;

public final class GeoapifyCoordenadas implements ConsultarCoordenadas {
    private final URI base;
    private final String chave;
    private final HttpClient cliente;
    private final JsonMapper json = JsonMapper.builder().build();

    public GeoapifyCoordenadas(URI base, String chave, HttpClient cliente) {
        if (base.getHost() == null
                || base.getUserInfo() != null
                || base.getQuery() != null
                || base.getFragment() != null
                || !("https".equals(base.getScheme())
                        || ("http".equals(base.getScheme())
                                && ("127.0.0.1".equals(base.getHost())
                                        || "localhost".equals(base.getHost())))))
            throw new IllegalArgumentException("URL de geocodificação inválida.");
        this.base = base;
        this.chave = chave;
        this.cliente = cliente;
    }

    @Override
    public List<EnderecoGeocodificado> buscar(String endereco) {
        if (chave == null || chave.isBlank()) throw indisponivel();
        try {
            var uri =
                    URI.create(
                            base
                                    + "?format=json&limit=5&lang=pt&text="
                                    + URLEncoder.encode(endereco, StandardCharsets.UTF_8)
                                    + "&apiKey="
                                    + URLEncoder.encode(chave, StandardCharsets.UTF_8));
            var resposta =
                    cliente.send(
                            HttpRequest.newBuilder(uri)
                                    .timeout(Duration.ofSeconds(10))
                                    .header("Accept", "application/json")
                                    .GET()
                                    .build(),
                            HttpResponse.BodyHandlers.ofString());
            if (resposta.statusCode() != 200 || resposta.body().length() > 1_000_000)
                throw indisponivel();
            var resultados = json.readTree(resposta.body()).path("results");
            if (!resultados.isArray()) throw indisponivel();
            var saida = new ArrayList<EnderecoGeocodificado>();
            for (var r : resultados) {
                if (!r.path("lat").isNumber()
                        || !r.path("lon").isNumber()
                        || !r.path("formatted").isString()) throw indisponivel();
                BigDecimal lat = r.path("lat").decimalValue(), lon = r.path("lon").decimalValue();
                if (lat.abs().compareTo(BigDecimal.valueOf(90)) > 0
                        || lon.abs().compareTo(BigDecimal.valueOf(180)) > 0) throw indisponivel();
                String fuso =
                        r.path("timezone").path("name").isString()
                                ? r.path("timezone").path("name").asString()
                                : null;
                if (fuso != null && !ZoneId.getAvailableZoneIds().contains(fuso)) fuso = null;
                saida.add(
                        new EnderecoGeocodificado(r.path("formatted").asString(), lat, lon, fuso));
            }
            return List.copyOf(saida);
        } catch (InterruptedException erro) {
            Thread.currentThread().interrupt();
            throw indisponivel();
        } catch (Exception erro) {
            throw indisponivel();
        }
    }

    private static FalhaNegocio indisponivel() {
        return new FalhaNegocio(
                CodigoErro.SERVICO_INDISPONIVEL,
                "Não foi possível consultar a geocodificação. Verifique a configuração ou tente novamente.");
    }
}
