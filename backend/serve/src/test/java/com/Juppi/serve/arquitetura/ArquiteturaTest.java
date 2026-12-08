package com.Juppi.serve.arquitetura;

import static org.junit.jupiter.api.Assertions.assertFalse;

import org.junit.jupiter.api.Test;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;

class ArquiteturaTest {
    private final Path fontes = Path.of("src/main/java/com/Juppi/serve");

    @Test
    void dominioEAplicacaoNaoDependemDeTransporteOuPersistencia() throws IOException {
        try (var arquivos = Files.walk(fontes)) {
            for (var caminho : arquivos.filter(p -> p.toString().endsWith(".java")).toList()) {
                String relativo =
                        fontes.relativize(caminho)
                                .toString()
                                .replace(java.io.File.separatorChar, '/');
                if (!relativo.contains("/dominio/") && !relativo.contains("/aplicacao/")) continue;
                String conteudo = Files.readString(caminho);
                for (String proibido :
                        List.of(
                                "org.springframework",
                                "jakarta.",
                                "java.sql.",
                                ".api.",
                                ".persistencia.",
                                ".infraestrutura."))
                    assertFalse(conteudo.contains(proibido), relativo + " depende de " + proibido);
            }
        }
    }

    @Test
    void controllersNaoExecutamSqlENaoRetornamMapGenerico() throws IOException {
        try (var arquivos = Files.walk(fontes)) {
            for (var caminho :
                    arquivos.filter(p -> p.toString().endsWith("Controller.java")).toList()) {
                String conteudo = Files.readString(caminho);
                assertFalse(conteudo.contains("JdbcTemplate"), caminho.toString());
                assertFalse(conteudo.matches("(?s).*Map\s*<.*"), caminho.toString());
            }
        }
    }

    @Test
    void persistenciaDeIdentidadeNaoAcessaTabelasDoCatalogo() throws IOException {
        try (var arquivos = Files.walk(fontes.resolve("identidade/persistencia"))) {
            for (var caminho :
                    arquivos.filter(arquivo -> arquivo.toString().endsWith(".java")).toList()) {
                assertFalse(
                        Files.readString(caminho).contains("catalogo."),
                        caminho + " deve delegar operações de catálogo a um contrato do módulo.");
            }
        }
    }

    @Test
    void segredosNaoAparecemNoToStringDosDtos() {
        var login =
                new com.Juppi.serve.identidade.api.dto.LoginRequest(
                        "a@exemplo.com", "senha-super-secreta");
        assertFalse(login.toString().contains("senha-super-secreta"));
    }
}
