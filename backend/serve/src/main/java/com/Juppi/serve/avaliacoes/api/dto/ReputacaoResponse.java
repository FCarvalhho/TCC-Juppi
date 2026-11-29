package com.Juppi.serve.avaliacoes.api.dto;

import com.Juppi.serve.avaliacoes.dominio.Reputacao;

import java.math.BigDecimal;
import java.util.UUID;

public record ReputacaoResponse(UUID recursoId, BigDecimal media, long quantidadeAvaliacoes) {
    public static ReputacaoResponse de(Reputacao r) {
        return new ReputacaoResponse(r.recursoId(), r.media(), r.quantidadeAvaliacoes());
    }
}
