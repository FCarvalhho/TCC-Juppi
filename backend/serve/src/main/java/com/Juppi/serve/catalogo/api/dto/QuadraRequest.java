package com.Juppi.serve.catalogo.api.dto;

import static com.Juppi.serve.comum.dominio.CodigoErro.ENTRADA_INVALIDA;
import static com.Juppi.serve.comum.dominio.FalhaNegocio.exigir;

import com.Juppi.serve.catalogo.dominio.CobrancaEspaco;
import com.Juppi.serve.catalogo.dominio.DadosQuadra;
import com.Juppi.serve.catalogo.dominio.UnidadeCobranca;

import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.util.List;

public record QuadraRequest(
        @NotBlank @Size(max = 50) String nome,
        @Size(max = 2000) String descricao,
        @Size(max = 80) String tipoPiso,
        Boolean coberta,
        @Positive Integer esporteId,
        @DecimalMin("0.01") @DecimalMax("99999999.99") @Digits(integer = 8, fraction = 2)
                BigDecimal precoHora,
        @Size(min = 1, max = 30) List<@NotNull @Positive Integer> esporteIds,
        Boolean iluminada,
        UnidadeCobranca unidadeCobranca,
        @DecimalMin("0.01") @DecimalMax("99999999.99") @Digits(integer = 8, fraction = 2)
                BigDecimal precoSessao,
        @Positive Integer duracaoSessaoMinutos) {
    public DadosQuadra paraDominio() {
        exigir(
                (esporteId != null) != (esporteIds != null),
                ENTRADA_INVALIDA,
                "Informe esporteId ou esporteIds, não ambos.");
        var modalidades = esporteIds == null ? List.of(esporteId) : esporteIds;
        var unidade = unidadeCobranca == null ? UnidadeCobranca.POR_HORA : unidadeCobranca;
        exigir(
                unidade == UnidadeCobranca.POR_HORA ? precoSessao == null : precoHora == null,
                ENTRADA_INVALIDA,
                "Informe somente o preço da unidade de cobrança escolhida.");
        return new DadosQuadra(
                nome,
                descricao,
                tipoPiso,
                Boolean.TRUE.equals(coberta),
                modalidades.isEmpty() ? 0 : modalidades.getFirst(),
                precoHora,
                modalidades,
                Boolean.TRUE.equals(iluminada),
                new CobrancaEspaco(
                        unidade,
                        unidade == UnidadeCobranca.POR_HORA ? precoHora : precoSessao,
                        duracaoSessaoMinutos));
    }
}
