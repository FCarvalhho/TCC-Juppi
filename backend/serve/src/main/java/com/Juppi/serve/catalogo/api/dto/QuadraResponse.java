package com.Juppi.serve.catalogo.api.dto;

import com.Juppi.serve.catalogo.api.UrlsFotosCatalogo;
import com.Juppi.serve.catalogo.dominio.Quadra;
import com.Juppi.serve.catalogo.dominio.TipoRecursoCatalogo;
import com.Juppi.serve.catalogo.dominio.UnidadeCobranca;

import java.math.BigDecimal;
import java.util.UUID;

public record QuadraResponse(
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
        UnidadeCobranca unidadeCobranca,
        BigDecimal precoUnitario,
        Integer duracaoSessaoMinutos,
        String fotoUrl) {

    public static QuadraResponse de(Quadra q) {
        return new QuadraResponse(
                q.id(),
                q.arenaId(),
                q.nome(),
                q.descricao(),
                q.tipoPiso(),
                q.coberta(),
                q.precoHora(),
                q.esporteId(),
                q.esporte(),
                q.iluminada(),
                q.cobranca().unidade(),
                q.cobranca().precoUnitario(),
                q.cobranca().duracaoSessaoMinutos(),
                UrlsFotosCatalogo.publica(TipoRecursoCatalogo.QUADRA, q.id(), q.versaoFoto()));
    }
}
