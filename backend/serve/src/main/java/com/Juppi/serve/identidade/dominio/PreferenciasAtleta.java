package com.Juppi.serve.identidade.dominio;

import java.util.List;

public record PreferenciasAtleta(String fotoUrl, List<Integer> esporteIds) {
    public PreferenciasAtleta {
        esporteIds = List.copyOf(esporteIds);
    }

    @Override
    public String toString() {
        return "PreferenciasAtleta[dados protegidos]";
    }
}
