package com.Juppi.serve.catalogo.dominio;

import java.math.BigDecimal;
import java.util.UUID;

public record Quadra(
        UUID id,
        UUID arenaId,
        String nome,
        String descricao,
        String tipoPiso,
        boolean coberta,
        BigDecimal precoHora,
        int esporteId,
        String esporte,
        boolean iluminada,
        CobrancaEspaco cobranca,
        long versaoFoto) {
    public Quadra(
            UUID id,
            UUID arenaId,
            String nome,
            String descricao,
            String tipoPiso,
            boolean coberta,
            BigDecimal precoHora,
            int esporteId,
            String esporte,
            boolean iluminada,
            CobrancaEspaco cobranca) {
        this(
                id, arenaId, nome, descricao, tipoPiso, coberta, precoHora, esporteId, esporte,
                iluminada, cobranca, 0);
    }

    public Quadra(
            UUID id,
            UUID arenaId,
            String nome,
            String descricao,
            String tipoPiso,
            boolean coberta,
            BigDecimal precoHora,
            int esporteId,
            String esporte) {
        this(
                id,
                arenaId,
                nome,
                descricao,
                tipoPiso,
                coberta,
                precoHora,
                esporteId,
                esporte,
                false,
                new CobrancaEspaco(UnidadeCobranca.POR_HORA, precoHora, null));
    }
}
