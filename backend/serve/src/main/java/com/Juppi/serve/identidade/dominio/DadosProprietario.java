package com.Juppi.serve.identidade.dominio;

public record DadosProprietario(
        String razaoSocial, TipoDocumento tipoDocumento, String numeroDocumento, String telefone) {}
