package com.Juppi.serve.catalogo.api.dto;

import com.Juppi.serve.catalogo.dominio.Esporte;

public record EsporteResponse(int id, String nome) {

    public static EsporteResponse de(Esporte e) {
        return new EsporteResponse(e.id(), e.nome());
    }
}
