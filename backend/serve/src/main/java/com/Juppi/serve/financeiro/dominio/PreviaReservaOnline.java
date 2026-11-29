package com.Juppi.serve.financeiro.dominio;

import com.Juppi.serve.catalogo.dominio.OrcamentoEspaco;

public record PreviaReservaOnline(
        OrcamentoEspaco cobranca,
        java.math.BigDecimal valorAPagar,
        java.math.BigDecimal desconto,
        java.util.UUID beneficioId,
        CancelamentoPrevisto cancelamento,
        String avisoPagamento) {}
