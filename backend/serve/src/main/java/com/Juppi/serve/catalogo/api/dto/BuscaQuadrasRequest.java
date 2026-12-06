package com.Juppi.serve.catalogo.api.dto;

import com.Juppi.serve.catalogo.dominio.FiltroBuscaQuadras;
import com.Juppi.serve.catalogo.dominio.UnidadeCobranca;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

import org.springframework.format.annotation.DateTimeFormat;

import java.math.BigDecimal;
import java.time.OffsetDateTime;

public record BuscaQuadrasRequest(
        @NotNull @DecimalMin("-90") @DecimalMax("90") BigDecimal latitude,
        @NotNull @DecimalMin("-180") @DecimalMax("180") BigDecimal longitude,
        @NotNull @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) OffsetDateTime inicio,
        @NotNull @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) OffsetDateTime fim,
        @Positive Integer esporteId,
        @DecimalMin(value = "0", inclusive = false) @DecimalMax("100") BigDecimal raioKm,
        @DecimalMin("0") BigDecimal precoMin,
        @DecimalMin("0") BigDecimal precoMax,
        @Size(max = 100) String bairro,
        UnidadeCobranca unidadeCobranca,
        @Size(max = 50) String modalidade) {
    public BuscaQuadrasRequest {
        if (raioKm == null) raioKm = BigDecimal.valueOf(20);
    }

    public FiltroBuscaQuadras paraDominio() {
        return new FiltroBuscaQuadras(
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
                modalidade);
    }
}
