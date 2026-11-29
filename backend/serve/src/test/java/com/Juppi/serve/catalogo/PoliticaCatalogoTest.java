package com.Juppi.serve.catalogo;

import static org.junit.jupiter.api.Assertions.*;

import com.Juppi.serve.catalogo.dominio.*;
import com.Juppi.serve.comum.dominio.FalhaNegocio;

import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.util.*;

class PoliticaCatalogoTest {
    final PoliticaCatalogo politica = new PoliticaCatalogo();

    DadosArena dados(String nome, String endereco, String telefone) {
        return new DadosArena(
                nome,
                "Descrição",
                endereco,
                null,
                "Goiânia",
                "GO",
                new BigDecimal("-16.68"),
                new BigDecimal("-49.25"),
                "America/Sao_Paulo",
                telefone);
    }

    Arena atual() {
        var dados = dados("Arena", "Rua teste", null);
        return new Arena(
                UUID.randomUUID(),
                dados.nome(),
                dados.descricao(),
                dados.endereco(),
                dados.bairro(),
                dados.cidade(),
                dados.estado(),
                dados.latitude(),
                dados.longitude(),
                dados.fusoHorario(),
                dados.telefoneContato(),
                SituacaoPublicacao.PUBLICADA,
                UUID.randomUUID(),
                true);
    }

    @Test
    void telefoneEDescricaoNaoExigemNovaAprovacao() {
        var campos =
                politica.camposAlterados(
                        atual(), politica.normalizar(dados("Arena", "Rua teste", "11999999999")));
        assertEquals(List.of("telefoneContato"), campos);
        assertFalse(politica.exigeNovaAprovacao(campos));
        assertFalse(politica.exigeNovaAprovacao(List.of("descricao")));
    }

    @Test
    void nomeEnderecoLocalizacaoEFusoExigemNovaAprovacao() {
        for (String campo :
                List.of(
                        "nome",
                        "endereco",
                        "bairro",
                        "cidade",
                        "estado",
                        "latitude",
                        "longitude",
                        "fusoHorario")) assertTrue(politica.exigeNovaAprovacao(List.of(campo)));
    }

    @Test
    void espacosECoordenadasNumericamenteIguaisNaoGeramRevisao() {
        var normalizados = politica.normalizar(dados(" Arena ", " Rua teste ", " "));
        assertTrue(politica.camposAlterados(atual(), normalizados).isEmpty());
    }

    @Test
    void normalizaListaDeModalidadesSemPerderAssociacoes() {
        var dados =
                new DadosQuadra(
                        " Quadra ", null, null, true, 3, new BigDecimal("100.00"), List.of(3, 1));
        var resultado = politica.normalizar(dados);
        assertEquals(List.of(1, 3), resultado.esporteIds());
        assertEquals("Quadra", resultado.nome());
    }

    @Test
    void rejeitaModalidadesDuplicadasAusentesOuInvalidas() {
        for (var modalidades : List.of(List.<Integer>of(), List.of(1, 1), List.of(-1)))
            assertThrows(
                    FalhaNegocio.class,
                    () ->
                            politica.normalizar(
                                    new DadosQuadra(
                                            "Quadra",
                                            null,
                                            null,
                                            false,
                                            1,
                                            BigDecimal.TEN,
                                            modalidades)));
        assertThrows(
                FalhaNegocio.class,
                () ->
                        politica.normalizar(
                                new DadosQuadra(
                                        "Quadra", null, null, false, 1, BigDecimal.TEN, null)));
    }

    @Test
    void preservaCompatibilidadeComModalidadeUnica() {
        var resultado =
                politica.normalizar(
                        new DadosQuadra("Quadra", null, null, false, 4, BigDecimal.TEN));
        assertEquals(List.of(4), resultado.esporteIds());
        assertEquals(BigDecimal.TEN, resultado.precoHora());
    }

    @Test
    void rejeitaPrecoComPrecisaoExcessivaOuNegativo() {
        for (var preco :
                List.of(
                        new BigDecimal("10.001"),
                        BigDecimal.ZERO,
                        new BigDecimal("-1"),
                        new BigDecimal("100000000")))
            assertThrows(
                    FalhaNegocio.class,
                    () ->
                            politica.normalizar(
                                    new DadosQuadra("Quadra", null, null, false, 1, preco)));
    }

    @Test
    void listaDeModalidadesRecebidaNaoPodeSerAlteradaDepois() {
        var modalidades = new ArrayList<>(List.of(1, 2));
        var dados = new DadosQuadra("Quadra", null, null, false, 1, BigDecimal.TEN, modalidades);
        modalidades.clear();
        assertEquals(List.of(1, 2), dados.esporteIds());
        assertThrows(UnsupportedOperationException.class, () -> dados.esporteIds().add(3));
    }
}
