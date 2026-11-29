package com.Juppi.serve.identidade.dominio;

import java.time.Instant;
import java.util.UUID;

public record TokenRecuperacao(UUID usuarioId, String hash, Instant expiraEm) {
    @Override
    public String toString() {
        return "TokenRecuperacao[dados protegidos]";
    }
}
