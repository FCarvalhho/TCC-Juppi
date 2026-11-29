package com.Juppi.serve.identidade.dominio;

public interface EnviarRecuperacaoSenha {
    void enviar(String destinatario, String token);
}
