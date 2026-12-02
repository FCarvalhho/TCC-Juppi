package com.Juppi.serve.catalogo.dominio;

import java.math.BigDecimal;
import java.time.ZoneId;
import java.util.UUID;

public record ContextoQuadra(
        UUID id,
        UUID arenaId,
        UUID proprietarioId,
        BigDecimal precoHora,
        ZoneId fuso,
        boolean disponivel,
        CobrancaEspaco cobranca) {
    public ContextoQuadra(
            UUID id,
            UUID arenaId,
            UUID proprietarioId,
            BigDecimal precoHora,
            ZoneId fuso,
            boolean disponivel) {
        this(
                id,
                arenaId,
                proprietarioId,
                precoHora,
                fuso,
                disponivel,
                new CobrancaEspaco(UnidadeCobranca.POR_HORA, precoHora, null));
    }
}
