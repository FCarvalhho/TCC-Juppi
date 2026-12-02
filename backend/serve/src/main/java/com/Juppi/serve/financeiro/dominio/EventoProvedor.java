package com.Juppi.serve.financeiro.dominio;

public record EventoProvedor(
        String id,
        String tipo,
        String checkoutExterno,
        String cobrancaExterna,
        String referenciaExterna) {}
