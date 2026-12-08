package com.Juppi.serve.identidade.aplicacao;

public interface RecuperarSenha {
    void solicitar(String email);

    void redefinir(String token, String senha);
}
