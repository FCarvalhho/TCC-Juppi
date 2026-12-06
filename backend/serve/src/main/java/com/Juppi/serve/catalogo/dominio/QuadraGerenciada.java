package com.Juppi.serve.catalogo.dominio;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

public record QuadraGerenciada(
        UUID id,
        UUID arenaId,
        String nome,
        String descricao,
        String tipoPiso,
        boolean coberta,
        BigDecimal precoHora,
        boolean ativa,
        List<Esporte> modalidades,
        boolean iluminada,
        CobrancaEspaco cobranca,
        long versaoFoto) {
    public QuadraGerenciada(
            UUID id,
            UUID arenaId,
            String nome,
            String descricao,
            String tipoPiso,
            boolean coberta,
            BigDecimal precoHora,
            boolean ativa,
            List<Esporte> modalidades,
            boolean iluminada,
            CobrancaEspaco cobranca) {
        this(
                id,
                arenaId,
                nome,
                descricao,
                tipoPiso,
                coberta,
                precoHora,
                ativa,
                modalidades,
                iluminada,
                cobranca,
                0);
    }

    public QuadraGerenciada {
        modalidades = List.copyOf(modalidades);
    }

    public QuadraGerenciada(
            UUID id,
            UUID arenaId,
            String nome,
            String descricao,
            String tipoPiso,
            boolean coberta,
            BigDecimal precoHora,
            boolean ativa,
            List<Esporte> modalidades) {
        this(
                id,
                arenaId,
                nome,
                descricao,
                tipoPiso,
                coberta,
                precoHora,
                ativa,
                modalidades,
                false,
                new CobrancaEspaco(UnidadeCobranca.POR_HORA, precoHora, null));
    }
}
