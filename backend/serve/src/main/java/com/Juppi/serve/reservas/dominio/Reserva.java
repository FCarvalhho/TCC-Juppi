package com.Juppi.serve.reservas.dominio;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

public record Reserva(
        UUID id,
        UUID quadraId,
        UUID atletaId,
        UUID arenaId,
        String nomeArena,
        String nomeQuadra,
        int esporteId,
        Instant inicio,
        Instant fim,
        String fusoHorario,
        StatusReserva status,
        ModalidadeReserva modalidadeReserva,
        BigDecimal precoTotal,
        Instant criadoEm,
        Instant confirmadaEm,
        String motivo,
        CondicoesContratadas condicoes,
        UUID beneficioId,
        BigDecimal percentualBeneficio,
        UUID remarcadaDeId) {
    public Reserva(
            UUID id,
            UUID quadraId,
            UUID atletaId,
            UUID arenaId,
            String nomeArena,
            String nomeQuadra,
            int esporteId,
            Instant inicio,
            Instant fim,
            String fusoHorario,
            StatusReserva status,
            ModalidadeReserva modalidadeReserva,
            BigDecimal precoTotal,
            Instant criadoEm,
            Instant confirmadaEm,
            String motivo) {
        this(
                id,
                quadraId,
                atletaId,
                arenaId,
                nomeArena,
                nomeQuadra,
                esporteId,
                inicio,
                fim,
                fusoHorario,
                status,
                modalidadeReserva,
                precoTotal,
                criadoEm,
                confirmadaEm,
                motivo,
                null,
                null,
                BigDecimal.ZERO,
                null);
    }
}
