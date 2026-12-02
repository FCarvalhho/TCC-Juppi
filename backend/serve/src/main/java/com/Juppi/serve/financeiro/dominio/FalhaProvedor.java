package com.Juppi.serve.financeiro.dominio;

/** Não carrega corpo HTTP, credenciais ou dados do pagador na mensagem. */
public final class FalhaProvedor extends RuntimeException {
    private final boolean resultadoIndeterminado;

    public FalhaProvedor(boolean resultadoIndeterminado) {
        super("Não foi possível concluir a comunicação com o provedor de pagamento.");
        this.resultadoIndeterminado = resultadoIndeterminado;
    }

    public boolean resultadoIndeterminado() {
        return resultadoIndeterminado;
    }
}
