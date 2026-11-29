package com.Juppi.serve.catalogo.dominio;

import java.time.Instant;

public record IntervaloOcupado(Instant inicio, Instant fim) {

    public boolean sobrepoe(Instant de, Instant ate) {
        return de.isBefore(fim) && ate.isAfter(inicio);
    }
}
