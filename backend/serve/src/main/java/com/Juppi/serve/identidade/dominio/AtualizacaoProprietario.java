package com.Juppi.serve.identidade.dominio;

public record AtualizacaoProprietario(
        String razaoSocial, String nomeFantasia, String telefone, long versao) {
    @Override
    public String toString() {
        return "AtualizacaoProprietario[dados protegidos]";
    }
}
