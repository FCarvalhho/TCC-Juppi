package com.Juppi.serve.reservas;

import static org.junit.jupiter.api.Assertions.*;

import com.Juppi.serve.comum.dominio.FalhaNegocio;
import com.Juppi.serve.reservas.dominio.BeneficioReserva;

import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.*;
import java.util.UUID;

class BeneficioReservaTest {
    @Test
    void percentualIncideSobreNovaLocacaoEInicioExatamenteNoVencimentoVale() {
        var arena = UUID.randomUUID();
        var atleta = UUID.randomUUID();
        var agora = Instant.parse("2026-11-13T12:00:00Z");
        var fim = agora.plus(Duration.ofDays(7));
        var b =
                new BeneficioReserva(
                        UUID.randomUUID(),
                        arena,
                        atleta,
                        UUID.randomUUID(),
                        new BigDecimal("25"),
                        agora,
                        fim,
                        null,
                        null);
        assertEquals(
                new BigDecimal("150.00"),
                b.aplicar(atleta, arena, fim, agora, new BigDecimal("200")));
        assertThrows(
                FalhaNegocio.class,
                () -> b.aplicar(atleta, arena, fim.plusNanos(1), agora, new BigDecimal("200")));
        assertThrows(
                FalhaNegocio.class,
                () -> b.aplicar(UUID.randomUUID(), arena, fim, agora, new BigDecimal("200")));
    }
}
