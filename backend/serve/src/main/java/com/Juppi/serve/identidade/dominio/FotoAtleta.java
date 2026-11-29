package com.Juppi.serve.identidade.dominio;

public record FotoAtleta(byte[] conteudo, String tipo) {
    public FotoAtleta {
        conteudo = conteudo.clone();
    }

    @Override
    public byte[] conteudo() {
        return conteudo.clone();
    }

    @Override
    public String toString() {
        return "FotoAtleta[conteúdo protegido]";
    }
}
