package com.Juppi.serve.identidade.aplicacao;

import com.Juppi.serve.identidade.dominio.Acesso;

import java.util.UUID;

public interface Autenticar {
    Acesso login(String email, String senha);

    void logout(UUID usuario, String token);
}
