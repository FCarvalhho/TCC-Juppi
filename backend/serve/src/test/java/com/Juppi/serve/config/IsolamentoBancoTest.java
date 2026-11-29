package com.Juppi.serve.config;

import static org.junit.jupiter.api.Assertions.*;

import org.junit.jupiter.api.Test;

class IsolamentoBancoTest {
    @Test
    void recusaBancoHabitualAntesDeConectar() {
        for (String url :
                new String[] {
                    "jdbc:postgresql://localhost:5432/postgres",
                    "jdbc:postgresql://localhost:5432/juppi",
                    "jdbc:postgresql://localhost/juppi_mvp?currentSchema=outro",
                    "jdbc:postgresql://senha@localhost/juppi_mvp"
                })
            assertThrows(IllegalStateException.class, () -> IsolamentoBancoConfig.validarUrl(url));
    }

    @Test
    void permiteSomenteBasesMvpOuTesteExplicitamenteSeparadas() {
        for (String nome :
                new String[] {
                    "juppi_mvp",
                    "juppi_mvp_desenvolvimento",
                    "juppi_test_123abc",
                    "juppi_test_upgrade_123abc"
                })
            assertDoesNotThrow(() ->
                    IsolamentoBancoConfig.validarUrl("jdbc:postgresql://127.0.0.1:5434/" + nome));
    }
}
