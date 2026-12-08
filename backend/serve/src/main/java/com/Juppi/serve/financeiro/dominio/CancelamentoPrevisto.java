package com.Juppi.serve.financeiro.dominio;

import java.math.BigDecimal;

public record CancelamentoPrevisto(
        boolean permitido,
        int percentualReembolso,
        BigDecimal valorPago,
        BigDecimal valorReembolso,
        BigDecimal valorRetido,
        String aviso) {}
