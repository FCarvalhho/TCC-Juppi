package com.Juppi.serve.catalogo.api.dto;

import com.Juppi.serve.catalogo.api.UrlsFotosCatalogo;
import com.Juppi.serve.catalogo.dominio.QuadraGerenciada;
import com.Juppi.serve.catalogo.dominio.TipoRecursoCatalogo;
import com.Juppi.serve.catalogo.dominio.UnidadeCobranca;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

/** Mantém os campos da modalidade principal para clientes do contrato anterior. */
public record QuadraGerenciadaResponse(
        UUID id,
        UUID arenaId,
        String nome,
        String descricao,
        String tipoPiso,
        boolean coberta,
        BigDecimal precoHora,
        Integer esporteId,
        String esporte,
        boolean ativa,
        List<EsporteResponse> modalidades,
        boolean iluminada,
        UnidadeCobranca unidadeCobranca,
        BigDecimal precoUnitario,
        Integer duracaoSessaoMinutos,
        String fotoUrl) {
    public static QuadraGerenciadaResponse de(QuadraGerenciada quadra) {
        var principal = quadra.modalidades().isEmpty() ? null : quadra.modalidades().getFirst();
        return new QuadraGerenciadaResponse(
                quadra.id(),
                quadra.arenaId(),
                quadra.nome(),
                quadra.descricao(),
                quadra.tipoPiso(),
                quadra.coberta(),
                quadra.precoHora(),
                principal == null ? null : principal.id(),
                principal == null ? null : principal.nome(),
                quadra.ativa(),
                quadra.modalidades().stream().map(EsporteResponse::de).toList(),
                quadra.iluminada(),
                quadra.cobranca().unidade(),
                quadra.cobranca().precoUnitario(),
                quadra.cobranca().duracaoSessaoMinutos(),
                UrlsFotosCatalogo.publica(
                        TipoRecursoCatalogo.QUADRA, quadra.id(), quadra.versaoFoto()));
    }
}
