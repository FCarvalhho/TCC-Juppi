package com.Juppi.serve.comum.dominio;

public record Paginacao(int pagina) {

    public static final int TAMANHO = 50;

    public Paginacao {
        FalhaNegocio.exigir(
                pagina >= 0 && pagina <= 10000, CodigoErro.ENTRADA_INVALIDA, "Página inválida.");
    }

    public int deslocamento() {
        return pagina * TAMANHO;
    }
}
