package com.Juppi.serve.catalogo.dominio;

import java.math.BigDecimal;
import java.util.UUID;

public record Arena(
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
        boolean ativa) {

    public boolean publicada() {
        return ativa && situacao == SituacaoPublicacao.PUBLICADA;
    }
}
