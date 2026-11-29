package com.Juppi.serve.config;

import com.Juppi.serve.catalogo.aplicacao.*;
import com.Juppi.serve.catalogo.dominio.ConsultarCoordenadas;
import com.Juppi.serve.catalogo.infraestrutura.GeoapifyCoordenadas;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnMissingBean;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.net.URI;
import java.net.http.HttpClient;
import java.time.Duration;

@Configuration
public class GeocodificacaoConfig {
    @Bean
    @ConditionalOnMissingBean(ConsultarCoordenadas.class)
    ConsultarCoordenadas consultarCoordenadas(
            @Value("${juppi.geoapify.url:https://api.geoapify.com/v1/geocode/search}") String url,
            @Value("${juppi.geoapify.chave:}") String chave) {
        return new GeoapifyCoordenadas(
                URI.create(url),
                chave,
                HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5)).build());
    }

    @Bean
    GeocodificarEndereco geocodificarEndereco(ConsultarCoordenadas coordenadas) {
        return new ServicoGeocodificacao(coordenadas);
    }
}
