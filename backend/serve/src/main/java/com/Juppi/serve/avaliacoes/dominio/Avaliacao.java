package com.Juppi.serve.avaliacoes.dominio;

import java.time.Instant;
import java.util.UUID;

public record Avaliacao(
        UUID id, UUID reservaId, UUID arenaId, int nota, String comentario, Instant criadaEm) {}
