package com.Juppi.serve.catalogo.dominio;

import java.math.BigDecimal;
import java.util.UUID;

public record QuadraDisponivel(
        UUID quadraId,
        UUID arenaId,
        String nomeArena,
        String nomeQuadra,
        BigDecimal distanciaKm,
        BigDecimal precoHora,
        boolean iluminada,
        CobrancaEspaco cobranca,
        long versaoFoto,
        long versaoFotoArena) {
    public QuadraDisponivel(
            UUID quadraId,
            UUID arenaId,
            String nomeArena,
            String nomeQuadra,
            BigDecimal distanciaKm,
            BigDecimal precoHora,
            boolean iluminada,
            CobrancaEspaco cobranca) {
        this(
                quadraId,
                arenaId,
                nomeArena,
                nomeQuadra,
                distanciaKm,
                precoHora,
                iluminada,
                cobranca,
                0,
                0);
    }

    public QuadraDisponivel(
            UUID quadraId,
            UUID arenaId,
            String nomeArena,
            String nomeQuadra,
            BigDecimal distanciaKm,
            BigDecimal precoHora) {
        this(
                quadraId,
                arenaId,
                nomeArena,
                nomeQuadra,
                distanciaKm,
                precoHora,
                false,
                new CobrancaEspaco(UnidadeCobranca.POR_HORA, precoHora, null));
    }
}
