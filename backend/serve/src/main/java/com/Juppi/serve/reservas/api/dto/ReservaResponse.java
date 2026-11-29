package com.Juppi.serve.reservas.api.dto;

import com.Juppi.serve.reservas.dominio.ModalidadeReserva;
import com.Juppi.serve.reservas.dominio.Reserva;
import com.Juppi.serve.reservas.dominio.StatusReserva;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

public record ReservaResponse(
        UUID id,
        UUID quadraId,
        UUID atletaId,
        UUID arenaId,
        String nomeArena,
        String nomeQuadra,
        int esporteId,
        Instant inicio,
        Instant fim,
        StatusReserva status,
        ModalidadeReserva modalidadeReserva,
        BigDecimal precoTotal,
        Instant criadoEm,
        Instant confirmadaEm,
        String motivo,
        CondicoesContratadasResponse condicoes,
        UUID beneficioId,
        BigDecimal percentualBeneficio,
        UUID remarcadaDeId) {

    public static ReservaResponse de(Reserva r) {
        return new ReservaResponse(
                r.id(),
                r.quadraId(),
                r.atletaId(),
                r.arenaId(),
                r.nomeArena(),
                r.nomeQuadra(),
                r.esporteId(),
                r.inicio(),
                r.fim(),
                r.status(),
                r.modalidadeReserva(),
                r.precoTotal(),
                r.criadoEm(),
                r.confirmadaEm(),
                r.motivo(),
                CondicoesContratadasResponse.de(r.condicoes()),
                r.beneficioId(),
                r.percentualBeneficio(),
                r.remarcadaDeId());
    }
}
