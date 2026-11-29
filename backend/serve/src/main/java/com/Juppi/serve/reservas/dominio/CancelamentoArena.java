package com.Juppi.serve.reservas.dominio;

import java.time.Instant;
import java.util.UUID;

public record CancelamentoArena(
        UUID reservaId,
        UUID responsavelId,
        String motivo,
        Instant canceladaEm,
        Instant prazoEscolha,
        DecisaoCancelamentoArena decisao,
        UUID novaReservaId) {}
