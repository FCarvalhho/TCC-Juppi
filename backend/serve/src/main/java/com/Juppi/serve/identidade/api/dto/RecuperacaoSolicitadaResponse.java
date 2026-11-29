package com.Juppi.serve.identidade.api.dto;

public record RecuperacaoSolicitadaResponse(String mensagem) {
    public static RecuperacaoSolicitadaResponse generica() {
        return new RecuperacaoSolicitadaResponse(
                "Se houver uma conta ativa com esse e-mail, enviaremos as instruções de recuperação.");
    }
}
