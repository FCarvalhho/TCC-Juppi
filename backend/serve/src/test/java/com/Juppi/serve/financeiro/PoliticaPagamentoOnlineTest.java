package com.Juppi.serve.financeiro;

import static org.junit.jupiter.api.Assertions.*;

import com.Juppi.serve.comum.dominio.FalhaNegocio;
import com.Juppi.serve.financeiro.dominio.PoliticaPagamentoOnline;

import org.junit.jupiter.api.Test;

import java.time.*;

class PoliticaPagamentoOnlineTest {
    final PoliticaPagamentoOnline politica = new PoliticaPagamentoOnline();
    final Instant p = Instant.parse("2026-11-04T12:00:00Z");

    @Test
    void antecedenciaExataDeQuinzeMinutosAceitaEUmNanossegundoAMenosRecusado() {
        assertDoesNotThrow(() -> politica.validarAntecedencia(p, p.plusSeconds(900), 15));
        assertThrows(
                FalhaNegocio.class,
                () -> politica.validarAntecedencia(p, p.plusSeconds(900).minusNanos(1), 15));
    }

    @Test
    void configuracaoDeTrintaMinutosExigeTrinta() {
        assertThrows(
                FalhaNegocio.class, () -> politica.validarAntecedencia(p, p.plusSeconds(1200), 30));
        assertDoesNotThrow(() -> politica.validarAntecedencia(p, p.plusSeconds(1800), 30));
    }

    @Test
    void limiteDeSeisHorasIncluiExatamenteOLimiteSemJanelaGratis() {
        var pago = new java.math.BigDecimal("30.01");
        var inicio = p.plus(Duration.ofHours(6));
        var integral = politica.preverCancelamento(p.minusNanos(1), inicio, pago);
        assertEquals(100, integral.percentualReembolso());
        assertEquals(new java.math.BigDecimal("30.01"), integral.valorReembolso());
        var metade = politica.preverCancelamento(p, inicio, pago);
        assertEquals(50, metade.percentualReembolso());
        assertEquals(new java.math.BigDecimal("15.01"), metade.valorReembolso());
        assertEquals(new java.math.BigDecimal("15.00"), metade.valorRetido());
        assertEquals(
                50,
                politica.preverCancelamento(p, inicio.minus(Duration.ofHours(4)), pago)
                        .percentualReembolso());
    }

    @Test
    void inicioOuFaltaNaoGeraDireitoAReembolso() {
        var sem = politica.preverCancelamento(p, p, new java.math.BigDecimal("30.01"));
        assertFalse(sem.permitido());
        assertEquals(0, sem.percentualReembolso());
        assertEquals(new java.math.BigDecimal("0.00"), sem.valorReembolso());
    }

    @Test
    void cancelamentoTerminaNoInicioDaPartida() {
        Instant inicio = p.plusSeconds(1800);
        assertTrue(politica.podeCancelar(inicio.minusNanos(1), inicio, p));
        assertFalse(politica.podeCancelar(inicio, inicio, p));
    }

    @Test
    void checkoutDoProvedorTemMargemDentroDaRetencaoLocal() {
        assertEquals(14, politica.minutosCheckout(p, p.plusSeconds(900)));
        assertThrows(FalhaNegocio.class, () -> politica.minutosCheckout(p, p.plusSeconds(600)));
    }
}
