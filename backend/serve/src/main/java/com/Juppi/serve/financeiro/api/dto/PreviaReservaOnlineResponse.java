package com.Juppi.serve.financeiro.api.dto;

import com.Juppi.serve.catalogo.dominio.UnidadeCobranca;
import com.Juppi.serve.financeiro.dominio.PreviaReservaOnline;

import java.math.BigDecimal;

public record PreviaReservaOnlineResponse(
        UnidadeCobranca unidadeCobranca,
        BigDecimal precoUnitario,
        int duracaoMinutos,
        BigDecimal precoIntegral,
        BigDecimal valorAPagar,
        BigDecimal desconto,
        java.util.UUID beneficioId,
        CancelamentoPrevistoResponse cancelamento,
        String avisoPagamento) {
    public static PreviaReservaOnlineResponse de(PreviaReservaOnline p) {
        return new PreviaReservaOnlineResponse(
                p.cobranca().unidade(),
                p.cobranca().precoUnitario(),
                p.cobranca().duracaoMinutos(),
                p.cobranca().precoIntegral(),
                p.valorAPagar(),
                p.desconto(),
                p.beneficioId(),
                CancelamentoPrevistoResponse.de(p.cancelamento()),
                p.avisoPagamento());
    }
}
