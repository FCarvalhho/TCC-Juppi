package com.Juppi.serve.financeiro.api.dto;

import com.Juppi.serve.financeiro.dominio.MetodoPagamentoOnline;
import com.Juppi.serve.financeiro.dominio.RecebimentoOnline;
import com.Juppi.serve.financeiro.dominio.SituacaoRecebimentoOnline;

import java.math.BigDecimal;
import java.time.Instant;

public record RecebimentoOnlineResponse(
        BigDecimal valor,
        MetodoPagamentoOnline metodo,
        SituacaoRecebimentoOnline situacao,
        boolean confirmouReserva,
        Instant recebidoEm,
        BigDecimal valorReembolso,
        BigDecimal valorDevolvido,
        BigDecimal valorRetido) {
    public static RecebimentoOnlineResponse de(RecebimentoOnline r) {
        return new RecebimentoOnlineResponse(
                r.valor(),
                r.metodo(),
                r.situacao(),
                r.confirmouReserva(),
                r.recebidoEm(),
                r.valorReembolso(),
                r.valorDevolvido(),
                r.valorReembolso().signum() > 0
                        ? r.valor().subtract(r.valorReembolso())
                        : BigDecimal.ZERO);
    }
}
