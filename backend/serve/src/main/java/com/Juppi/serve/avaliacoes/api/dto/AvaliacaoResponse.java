package com.Juppi.serve.avaliacoes.api.dto;

import com.Juppi.serve.avaliacoes.dominio.Avaliacao;

import java.time.Instant;
import java.util.UUID;

public record AvaliacaoResponse(
        UUID id, UUID arenaId, int nota, String comentario, Instant criadaEm) {
    public static AvaliacaoResponse de(Avaliacao a) {
        return new AvaliacaoResponse(a.id(), a.arenaId(), a.nota(), a.comentario(), a.criadaEm());
    }
}
