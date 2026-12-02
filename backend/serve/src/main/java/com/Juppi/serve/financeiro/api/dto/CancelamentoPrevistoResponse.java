package com.Juppi.serve.financeiro.api.dto;

import com.Juppi.serve.financeiro.dominio.CancelamentoPrevisto;

import java.math.BigDecimal;

public record CancelamentoPrevistoResponse(
        boolean permitido,
        int percentualReembolso,
        BigDecimal valorPago,
        BigDecimal valorReembolso,
        BigDecimal valorRetido,
        String aviso) {
    public static CancelamentoPrevistoResponse de(CancelamentoPrevisto p) {
        return new CancelamentoPrevistoResponse(
                p.permitido(),
                p.percentualReembolso(),
                p.valorPago(),
                p.valorReembolso(),
                p.valorRetido(),
                p.aviso());
    }
}
