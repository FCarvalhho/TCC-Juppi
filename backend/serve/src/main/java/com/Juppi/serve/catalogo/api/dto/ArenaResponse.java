package com.Juppi.serve.catalogo.api.dto;

import com.Juppi.serve.catalogo.api.UrlsFotosCatalogo;
import com.Juppi.serve.catalogo.dominio.Arena;
import com.Juppi.serve.catalogo.dominio.SituacaoPublicacao;
import com.Juppi.serve.catalogo.dominio.TipoRecursoCatalogo;

import java.math.BigDecimal;
import java.util.UUID;

public record ArenaResponse(
        UUID id,
        String nome,
        String descricao,
        String endereco,
        String bairro,
        String cidade,
        String estado,
        BigDecimal latitude,
        BigDecimal longitude,
        String fusoHorario,
        String telefoneContato,
        SituacaoPublicacao situacao,
        UUID proprietarioId,
        boolean ativa,
        String fotoUrl) {

    public static ArenaResponse de(Arena a) {
        return new ArenaResponse(
                a.id(),
                a.nome(),
                a.descricao(),
                a.endereco(),
                a.bairro(),
                a.cidade(),
                a.estado(),
                a.latitude(),
                a.longitude(),
                a.fusoHorario(),
                a.telefoneContato(),
                a.situacao(),
                a.proprietarioId(),
                a.ativa(),
                UrlsFotosCatalogo.publica(TipoRecursoCatalogo.ARENA, a.id(), a.versaoFoto()));
    }
}
