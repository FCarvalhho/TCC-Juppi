package com.Juppi.serve.integracao;

import java.net.URI;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.SQLException;

/** Recusa bancos de uso diário antes de estabelecer qualquer conexão. */
final class BancoTeste {
    private BancoTeste() {}

    static String url(String variavel, String prefixo) {
        String valor = System.getenv(variavel);
        if (valor == null || !valor.startsWith("jdbc:postgresql://"))
            throw new IllegalStateException("Defina " + variavel + " para um banco dedicado.");
        URI uri = URI.create(valor.substring(5));
        String nome = uri.getPath() == null ? "" : uri.getPath().substring(1);
        if (!nome.matches(prefixo + "[a-zA-Z0-9_]*")
                || uri.getQuery() != null
                || uri.getUserInfo() != null)
            throw new IllegalStateException(
                    "Banco de teste deve começar com "
                            + prefixo
                            + " e não aceitar parâmetros de conexão.");
        return valor;
    }

    static String usuario() {
        return valor("JUPPI_TEST_DB_USER");
    }

    static String senha() {
        return valor("JUPPI_TEST_DB_PASSWORD");
    }

    private static String valor(String variavel) {
        String valor = System.getenv(variavel);
        if (valor == null || valor.isBlank()) throw new IllegalStateException("Defina " + variavel);
        return valor;
    }

    static Connection conectar(String url) throws SQLException {
        return DriverManager.getConnection(url, usuario(), senha());
    }
}
