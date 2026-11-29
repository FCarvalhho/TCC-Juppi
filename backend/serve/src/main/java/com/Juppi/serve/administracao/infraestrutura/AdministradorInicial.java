package com.Juppi.serve.administracao.infraestrutura;

import com.Juppi.serve.administracao.aplicacao.InicializarAdministrador;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

@Component
@ConditionalOnProperty(name = "juppi.admin.inicializar", havingValue = "true")
public class AdministradorInicial implements ApplicationRunner {
    private final InicializarAdministrador inicializacao;
    private final String email;
    private final String senha;

    public AdministradorInicial(
            InicializarAdministrador inicializacao,
            @Value("${JUPPI_ADMIN_EMAIL:}") String email,
            @Value("${JUPPI_ADMIN_SENHA:}") String senha) {
        this.inicializacao = inicializacao;
        this.email = email;
        this.senha = senha;
    }

    @Override
    public void run(ApplicationArguments argumentos) {
        inicializacao.inicializar(email, senha);
    }
}
