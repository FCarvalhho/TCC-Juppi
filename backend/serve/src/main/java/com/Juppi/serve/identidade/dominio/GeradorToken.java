package com.Juppi.serve.identidade.dominio;

public interface GeradorToken {
    String gerar();

    String hash(String token);

    boolean formatoValido(String token);
}
