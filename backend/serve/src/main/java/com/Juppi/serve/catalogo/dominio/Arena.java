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
        boolean ativa,
        long versaoFoto) {
    public Arena(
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
        this(
                id,
                nome,
                descricao,
                endereco,
                bairro,
                cidade,
                estado,
                latitude,
                longitude,
                fusoHorario,
                telefoneContato,
                situacao,
                proprietarioId,
                ativa,
                0);
    }

    public boolean publicada() {
        return ativa && situacao == SituacaoPublicacao.PUBLICADA;
    }
}
