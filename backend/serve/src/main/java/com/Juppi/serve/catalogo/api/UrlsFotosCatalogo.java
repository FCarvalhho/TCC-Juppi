package com.Juppi.serve.catalogo.api;

import com.Juppi.serve.catalogo.dominio.TipoRecursoCatalogo;

import java.util.UUID;

/** As rotas HTTP são montadas na camada de apresentação. */
public final class UrlsFotosCatalogo {
    private UrlsFotosCatalogo() {}

    public static String publica(TipoRecursoCatalogo tipo, UUID recurso, long versao) {
        return versao > 0 ? rota("catalogo", tipo, recurso) + "?versao=" + versao : null;
    }

    public static String gestao(TipoRecursoCatalogo tipo, UUID recurso, long versao) {
        return versao > 0 ? rota("gestao", tipo, recurso) + "?versao=" + versao : null;
    }

    private static String rota(String acesso, TipoRecursoCatalogo tipo, UUID recurso) {
        String colecao = tipo == TipoRecursoCatalogo.ARENA ? "arenas" : "quadras";
        return "/api/v1/" + acesso + "/" + colecao + "/" + recurso + "/foto";
    }
}
