package com.Juppi.serve.identidade.dominio;

public interface CifradorSenha {
    String codificar(String senha);

    boolean confere(String senha, String hash);
}
