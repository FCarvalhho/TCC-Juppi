package com.Juppi.serve.catalogo.dominio;

import java.math.BigDecimal;
import java.time.OffsetDateTime;

public record FiltroBuscaQuadras(
        BigDecimal latitude,
        BigDecimal longitude,
        OffsetDateTime inicio,
        OffsetDateTime fim,
        Integer esporteId,
        BigDecimal raioKm,
        BigDecimal precoMin,
        BigDecimal precoMax,
        String bairro,
        UnidadeCobranca unidadeCobranca,
        String modalidade) {
    public FiltroBuscaQuadras(
            BigDecimal latitude,
            BigDecimal longitude,
            OffsetDateTime inicio,
            OffsetDateTime fim,
            Integer esporteId,
            BigDecimal raioKm,
            BigDecimal precoMin,
            BigDecimal precoMax,
            String bairro,
            UnidadeCobranca unidadeCobranca) {
        this(
                latitude,
                longitude,
                inicio,
                fim,
                esporteId,
                raioKm,
                precoMin,
                precoMax,
                bairro,
                unidadeCobranca,
                null);
    }

    public FiltroBuscaQuadras(
            BigDecimal latitude,
            BigDecimal longitude,
            OffsetDateTime inicio,
            OffsetDateTime fim,
            Integer esporteId,
            BigDecimal raioKm,
            BigDecimal precoMin,
            BigDecimal precoMax,
            String bairro) {
        this(latitude, longitude, inicio, fim, esporteId, raioKm, precoMin, precoMax, bairro, null);
    }
}
