package com.Juppi.serve.reservas.api.dto;

import com.Juppi.serve.reservas.dominio.BeneficioReserva;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

public record BeneficioReservaResponse(
        UUID id,
        UUID arenaId,
        UUID reservaOrigemId,
        BigDecimal percentual,
        Instant concedidoEm,
        Instant expiraEm,
        UUID reservaRetidaId,
        UUID reservaConsumidaId) {
    public static BeneficioReservaResponse de(BeneficioReserva b) {
        return new BeneficioReservaResponse(
                b.id(),
                b.arenaId(),
                b.reservaOrigemId(),
                b.percentual(),
                b.concedidoEm(),
                b.expiraEm(),
                b.reservaRetidaId(),
                b.reservaConsumidaId());
    }
}
