package com.Juppi.serve.financeiro;

import static org.junit.jupiter.api.Assertions.*;

import com.Juppi.serve.comum.dominio.FalhaNegocio;
import com.Juppi.serve.financeiro.infraestrutura.AutenticadorWebhookAsaas;

import org.junit.jupiter.api.Test;

class AutenticadorWebhookAsaasTest {
    final String token = "token-exclusivo-apenas-para-teste-123456";

    @Test
    void exigeTokenConfiguradoCorreto() {
        var autenticador = new AutenticadorWebhookAsaas(true, token);
        assertDoesNotThrow(() -> autenticador.validar(token));
        assertThrows(FalhaNegocio.class, () -> autenticador.validar(null));
        assertThrows(FalhaNegocio.class, () -> autenticador.validar("outro"));
        assertFalse(autenticador.toString().contains(token));
    }

    @Test
    void configuracaoDesabilitadaOuTokenCurtoNaoAutorizaEvento() {
        assertThrows(
                FalhaNegocio.class,
                () -> new AutenticadorWebhookAsaas(false, token).validar(token));
        assertThrows(
                FalhaNegocio.class,
                () -> new AutenticadorWebhookAsaas(true, "curto").validar("curto"));
    }
}
