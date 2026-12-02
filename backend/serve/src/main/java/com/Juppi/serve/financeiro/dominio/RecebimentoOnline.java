package com.Juppi.serve.financeiro.dominio;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

public record RecebimentoOnline(
        String id,
        UUID checkoutId,
        BigDecimal valor,
        MetodoPagamentoOnline metodo,
        SituacaoRecebimentoOnline situacao,
        boolean confirmouReserva,
        Instant recebidoEm,
        BigDecimal valorReembolso,
        BigDecimal valorDevolvido) {}
