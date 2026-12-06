package com.Juppi.serve.catalogo.dominio;

import java.util.Objects;

/** Conteúdo da foto principal; nunca deve ser serializado no JSON do catálogo. */
public record FotoCatalogo(byte[] conteudo, String tipo, long versao) {
    public static final int LIMITE_BYTES = 2097152;

    public FotoCatalogo {
        conteudo = Objects.requireNonNull(conteudo).clone();
    }

    public FotoCatalogo(byte[] conteudo, String tipo) {
        this(conteudo, tipo, 0);
    }

    @Override
    public byte[] conteudo() {
        return conteudo.clone();
    }

    @Override
    public String toString() {
        return "FotoCatalogo[tipo=" + tipo + ", versao=" + versao + ", conteúdo protegido]";
    }
}
