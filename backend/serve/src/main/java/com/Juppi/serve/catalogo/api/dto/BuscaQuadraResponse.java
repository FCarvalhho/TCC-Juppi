package com.Juppi.serve.catalogo.api.dto;

import com.Juppi.serve.catalogo.dominio.QuadraDisponivel;
import com.Juppi.serve.catalogo.dominio.UnidadeCobranca;

import java.math.BigDecimal;
import java.util.UUID;

public record BuscaQuadraResponse(
        UUID quadraId,
        UUID arenaId,
        String nomeArena,
        String nomeQuadra,
        BigDecimal distanciaKm,
        BigDecimal precoHora,
        boolean iluminada,
        UnidadeCobranca unidadeCobranca,
        BigDecimal precoUnitario,
        Integer duracaoSessaoMinutos) {

    public static BuscaQuadraResponse de(QuadraDisponivel q) {
        return new BuscaQuadraResponse(
                q.quadraId(),
                q.arenaId(),
                q.nomeArena(),
                q.nomeQuadra(),
                q.distanciaKm(),
                q.precoHora(),
                q.iluminada(),
                q.cobranca().unidade(),
                q.cobranca().precoUnitario(),
                q.cobranca().duracaoSessaoMinutos());
    }
}
