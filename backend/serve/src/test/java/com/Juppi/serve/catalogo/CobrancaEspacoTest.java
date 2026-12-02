package com.Juppi.serve.catalogo;

import static org.junit.jupiter.api.Assertions.*;

import com.Juppi.serve.catalogo.dominio.*;
import com.Juppi.serve.comum.dominio.FalhaNegocio;

import org.junit.jupiter.api.Test;

import java.math.BigDecimal;

class CobrancaEspacoTest {
    @Test
    void duasHorasFormamUmaCotacaoSemDesconto() {
        var c = new CobrancaEspaco(UnidadeCobranca.POR_HORA, new BigDecimal("30.00"), null);
        assertEquals(new BigDecimal("60.00"), c.orcar(2).precoIntegral());
        assertEquals(120, c.orcar(2).duracaoMinutos());
        assertEquals(60, c.orcar(null).duracaoMinutos());
        assertThrows(FalhaNegocio.class, () -> c.orcar(0));
    }

    @Test
    void sessaoPreservaPrecoEDuracaoSemAceitarHoras() {
        var c = new CobrancaEspaco(UnidadeCobranca.POR_SESSAO, new BigDecimal("45.00"), 25);
        assertEquals(new BigDecimal("45.00"), c.orcar(null).precoIntegral());
        assertEquals(25, c.orcar(null).duracaoMinutos());
        assertThrows(FalhaNegocio.class, () -> c.orcar(1));
    }

    @Test
    void exigePrecoPositivoEDuracaoCoerente() {
        assertThrows(
                FalhaNegocio.class,
                () ->
                        new CobrancaEspaco(UnidadeCobranca.POR_HORA, BigDecimal.ZERO, null)
                                .validar());
        assertThrows(
                FalhaNegocio.class,
                () -> new CobrancaEspaco(UnidadeCobranca.POR_HORA, BigDecimal.TEN, 30).validar());
        assertThrows(
                FalhaNegocio.class,
                () ->
                        new CobrancaEspaco(UnidadeCobranca.POR_SESSAO, BigDecimal.TEN, null)
                                .validar());
    }
}
