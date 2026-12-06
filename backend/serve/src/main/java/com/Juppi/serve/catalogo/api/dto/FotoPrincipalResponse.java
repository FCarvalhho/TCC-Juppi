package com.Juppi.serve.catalogo.api.dto;

import com.Juppi.serve.catalogo.api.UrlsFotosCatalogo;
import com.Juppi.serve.catalogo.dominio.TipoRecursoCatalogo;

import java.util.UUID;

public record FotoPrincipalResponse(String fotoUrl, String fotoGestaoUrl, long versaoFoto) {
    public static FotoPrincipalResponse de(TipoRecursoCatalogo tipo, UUID recurso, long versao) {
        return new FotoPrincipalResponse(
                UrlsFotosCatalogo.publica(tipo, recurso, versao),
                UrlsFotosCatalogo.gestao(tipo, recurso, versao),
                versao);
    }
}
