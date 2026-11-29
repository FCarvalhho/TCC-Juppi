package com.Juppi.serve.reservas.dominio;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

public record ReservaPresencial(
        Reserva reserva,
        UUID registradaPor,
        Instant bloqueadaEm,
        String nomeCliente,
        String cpfCliente,
        SituacaoRecebimentoPresencial situacaoRecebimento,
        BigDecimal valorRecebido,
        UUID recebidoPor,
        Instant recebidoEm) {}
