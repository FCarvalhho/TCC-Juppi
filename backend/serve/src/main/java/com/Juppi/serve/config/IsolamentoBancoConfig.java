package com.Juppi.serve.config;

import org.springframework.beans.factory.config.BeanFactoryPostProcessor;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.env.Environment;

import java.net.URI;

/** Recusa o banco habitual antes de criar DataSource ou executar Flyway. */
@Configuration
public class IsolamentoBancoConfig {
    @Bean
    static BeanFactoryPostProcessor verificarBancoMvp(Environment ambiente) {
        return fabrica -> validarUrl(ambiente.getProperty("spring.datasource.url"));
    }

    public static void validarUrl(String valor) {
        try {
            if (valor == null || !valor.startsWith("jdbc:postgresql://"))
                throw new IllegalArgumentException();
            var uri = URI.create(valor.substring(5));
            String nome =
                    uri.getPath() == null || uri.getPath().isEmpty()
                            ? ""
                            : uri.getPath().substring(1);
            if (uri.getHost() == null
                    || uri.getUserInfo() != null
                    || uri.getQuery() != null
                    || !nome.matches("juppi_(mvp|test)(_[a-zA-Z0-9]+)*"))
                throw new IllegalArgumentException();
        } catch (IllegalArgumentException erro) {
            throw new IllegalStateException(
                    "Esta cópia exige banco separado juppi_mvp ou juppi_test_*; conexão recusada antes das migrations.");
        }
    }
}
