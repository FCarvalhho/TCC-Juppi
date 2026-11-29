package com.Juppi.serve.reservas.dominio;

import static com.Juppi.serve.comum.dominio.CodigoErro.CONFLITO;
import static com.Juppi.serve.comum.dominio.FalhaNegocio.exigir;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.util.UUID;

public record BeneficioReserva(
        UUID id,
        UUID arenaId,
        UUID atletaId,
        UUID reservaOrigemId,
        BigDecimal percentual,
        Instant concedidoEm,
        Instant expiraEm,
        UUID reservaRetidaId,
        UUID reservaConsumidaId) {
    public BigDecimal aplicar(
            UUID atleta, UUID arena, Instant inicio, Instant agora, BigDecimal precoIntegral) {
        exigir(
                atletaId.equals(atleta)
                        && arenaId.equals(arena)
                        && reservaConsumidaId == null
                        && agora.isBefore(expiraEm)
                        && !inicio.isAfter(expiraEm),
                CONFLITO,
                "Benefício indisponível para esta reserva.");
        return precoIntegral
                .multiply(BigDecimal.valueOf(100).subtract(percentual))
                .divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);
    }
}
