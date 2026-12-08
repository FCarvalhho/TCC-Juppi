package com.Juppi.serve.reservas.api.dto;

import com.Juppi.serve.catalogo.dominio.UnidadeCobranca;
import com.Juppi.serve.reservas.dominio.CondicoesContratadas;

import java.math.BigDecimal;

public record CondicoesContratadasResponse(
        UnidadeCobranca unidadeCobranca,
        BigDecimal precoUnitario,
        int duracaoMinutos,
        BigDecimal precoIntegral) {
    public static CondicoesContratadasResponse de(CondicoesContratadas c) {
        return c == null
                ? null
                : new CondicoesContratadasResponse(
                        c.unidadeCobranca(),
                        c.precoUnitario(),
                        c.duracaoMinutos(),
                        c.precoIntegral());
    }
}
