package com.Juppi.serve.integracao;

import static org.junit.jupiter.api.Assertions.*;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.annotation.DirtiesContext;

import java.util.*;

@SpringBootTest(
        webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT,
        properties = {
            "JUPPI_ADMIN_INICIALIZAR=true",
            "JUPPI_ADMIN_EMAIL=admin-integracao@juppi.invalid",
            "JUPPI_ADMIN_SENHA=SenhaApenasParaTeste123!",
            "spring.datasource.hikari.maximum-pool-size=2",
            "spring.datasource.hikari.minimum-idle=0"
        })
@DirtiesContext(classMode = DirtiesContext.ClassMode.AFTER_CLASS)
class AdministradorInicialIntegrationTest extends SuporteApiIntegration {
    @Override
    @org.junit.jupiter.api.BeforeAll
    void administrador() {
        // Este teste depende exclusivamente do bootstrap da aplicação, sem criar pela fixture.
    }

    @Test
    void administradorConfiguradoPorVariaveisDoEnvInicializaEAutenticaSemCadastroPublico()
            throws Exception {
        var acesso =
                obj(
                        requisitar(
                                "POST",
                                "/autenticacao/login",
                                null,
                                Map.of(
                                        "email",
                                        "admin-integracao@juppi.invalid",
                                        "senha",
                                        "SenhaApenasParaTeste123!"),
                                200));
        assertTrue(((List<?>) acesso.get("papeis")).contains("ADMINISTRADOR"));
        assertEquals(
                1,
                contar(
                        "SELECT count(*) FROM identidade.usuarios u JOIN identidade.usuarios_papeis p ON p.usuario_id=u.id WHERE u.email='admin-integracao@juppi.invalid' AND p.papel='ADMINISTRADOR'"));
    }
}
