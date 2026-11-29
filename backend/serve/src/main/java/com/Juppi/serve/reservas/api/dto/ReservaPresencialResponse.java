package com.Juppi.serve.reservas.api.dto;

import com.Juppi.serve.reservas.dominio.ReservaPresencial;
import com.Juppi.serve.reservas.dominio.SituacaoRecebimentoPresencial;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

public record ReservaPresencialResponse(
        ReservaResponse reserva,
        UUID registradaPor,
        Instant bloqueadaEm,
        String nomeCliente,
        String cpfCliente,
        SituacaoRecebimentoPresencial situacaoRecebimento,
        BigDecimal valorRecebido,
        UUID recebidoPor,
        Instant recebidoEm) {
    public static ReservaPresencialResponse de(ReservaPresencial r) {
        return new ReservaPresencialResponse(
                ReservaResponse.de(r.reserva()),
                r.registradaPor(),
                r.bloqueadaEm(),
                r.nomeCliente(),
                r.cpfCliente(),
                r.situacaoRecebimento(),
                r.valorRecebido(),
                r.recebidoPor(),
                r.recebidoEm());
    }
}
