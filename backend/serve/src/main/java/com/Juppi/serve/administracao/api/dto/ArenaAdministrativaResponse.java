package com.Juppi.serve.administracao.api.dto;

import com.Juppi.serve.catalogo.dominio.Arena;
import com.Juppi.serve.catalogo.dominio.SituacaoPublicacao;

import java.util.UUID;

public record ArenaAdministrativaResponse(
        UUID id,
        String nome,
        String endereco,
        String cidade,
        String estado,
        UUID proprietarioId,
        SituacaoPublicacao situacao) {

    public static ArenaAdministrativaResponse de(Arena a) {
        return new ArenaAdministrativaResponse(
                a.id(),
                a.nome(),
                a.endereco(),
                a.cidade(),
                a.estado(),
                a.proprietarioId(),
                a.situacao());
    }
}
