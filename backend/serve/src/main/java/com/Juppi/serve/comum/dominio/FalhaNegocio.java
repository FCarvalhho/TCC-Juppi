package com.Juppi.serve.comum.dominio;

public final class FalhaNegocio extends RuntimeException {
    private final CodigoErro codigo;

    public FalhaNegocio(CodigoErro codigo, String mensagem) {
        super(mensagem);
        this.codigo = codigo;
    }

    public CodigoErro codigo() {
        return codigo;
    }

    public static void exigir(boolean condicao, CodigoErro codigo, String mensagem) {
        if (!condicao) throw new FalhaNegocio(codigo, mensagem);
    }

    public static FalhaNegocio naoEncontrado(String recurso) {
        return new FalhaNegocio(CodigoErro.NAO_ENCONTRADO, recurso + " não encontrado.");
    }
}
