package com.Juppi.serve.reservas.api.dto;

import com.Juppi.serve.reservas.dominio.*;

import java.time.Instant;
import java.util.UUID;

public record CancelamentoArenaResponse(
        UUID reservaId,
        UUID responsavelId,
        String motivo,
        Instant canceladaEm,
        Instant prazoEscolha,
        DecisaoCancelamentoArena decisao,
        UUID novaReservaId) {
    public static CancelamentoArenaResponse de(CancelamentoArena c) {
        return new CancelamentoArenaResponse(
                c.reservaId(),
                c.responsavelId(),
                c.motivo(),
                c.canceladaEm(),
                c.prazoEscolha(),
                c.decisao(),
                c.novaReservaId());
    }
}
