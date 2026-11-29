package com.Juppi.serve.financeiro.dominio;

import java.time.Instant;

public record CheckoutProvedor(String id, String url, Instant expiraEm) {
    public CheckoutProvedor(String id, String url) {
        this(id, url, null);
    }
}
