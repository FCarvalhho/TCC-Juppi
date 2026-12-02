package com.Juppi.serve.catalogo.dominio;

import java.math.BigDecimal;
import java.util.List;

public record DadosQuadra(
        String nome,
        String descricao,
        String tipoPiso,
        boolean coberta,
        int esporteId,
        BigDecimal precoHora,
        List<Integer> esporteIds,
        boolean iluminada,
        CobrancaEspaco cobranca) {
    public DadosQuadra {
        esporteIds =
                esporteIds == null
                        ? null
                        : java.util.Collections.unmodifiableList(
                                new java.util.ArrayList<>(esporteIds));
    }

    public DadosQuadra(
            String nome,
            String descricao,
            String tipoPiso,
            boolean coberta,
            int esporteId,
            BigDecimal precoHora,
            List<Integer> esporteIds) {
        this(
                nome,
                descricao,
                tipoPiso,
                coberta,
                esporteId,
                precoHora,
                esporteIds,
                false,
                new CobrancaEspaco(UnidadeCobranca.POR_HORA, precoHora, null));
    }

    public DadosQuadra(
            String nome,
            String descricao,
            String tipoPiso,
            boolean coberta,
            int esporteId,
            BigDecimal precoHora) {
        this(nome, descricao, tipoPiso, coberta, esporteId, precoHora, List.of(esporteId));
    }
}
