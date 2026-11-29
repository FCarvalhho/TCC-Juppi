package com.Juppi.serve.reservas;

import static org.junit.jupiter.api.Assertions.*;

import com.Juppi.serve.comum.dominio.FalhaNegocio;
import com.Juppi.serve.reservas.dominio.ConfiguracaoReservas;

import org.junit.jupiter.api.Test;

import java.util.UUID;

class ConfiguracaoReservasTest {
    @Test
    void minimoDeQuinzeMinutosAceito() {
        assertEquals(15, new ConfiguracaoReservas(UUID.randomUUID(), 15).antecedenciaMinutos());
    }

    @Test
    void abaixoDoMinimoRejeitado() {
        assertThrows(FalhaNegocio.class, () -> new ConfiguracaoReservas(UUID.randomUUID(), 14));
        assertThrows(FalhaNegocio.class, () -> new ConfiguracaoReservas(UUID.randomUUID(), -1));
    }
}
