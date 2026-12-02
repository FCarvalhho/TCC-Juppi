package com.Juppi.serve.identidade.dominio;

public record AtualizacaoAtleta(String nomeCompleto, long versao) {
    @Override
    public String toString() {
        return "AtualizacaoAtleta[dados protegidos]";
    }
}
