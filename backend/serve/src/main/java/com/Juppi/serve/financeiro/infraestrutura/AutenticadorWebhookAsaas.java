package com.Juppi.serve.financeiro.infraestrutura;

import static com.Juppi.serve.comum.dominio.CodigoErro.ACESSO_NEGADO;
import static com.Juppi.serve.comum.dominio.FalhaNegocio.exigir;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;

public final class AutenticadorWebhookAsaas
        implements com.Juppi.serve.financeiro.aplicacao.ValidarOrigemPagamento {
    private final byte[] token;
    private final boolean habilitado;

    public AutenticadorWebhookAsaas(boolean habilitado, String token) {
        this.habilitado = habilitado;
        this.token = (token == null ? "" : token).getBytes(StandardCharsets.UTF_8);
    }

    public void validar(String recebido) {
        exigir(
                habilitado
                        && token.length >= 32
                        && recebido != null
                        && MessageDigest.isEqual(token, recebido.getBytes(StandardCharsets.UTF_8)),
                ACESSO_NEGADO,
                "Autenticação do provedor inválida.");
    }

    @Override
    public String toString() {
        return "AutenticadorWebhookAsaas[token=PROTEGIDO]";
    }
}
