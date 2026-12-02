package com.Juppi.serve.catalogo.dominio;

import java.math.BigDecimal;

public record OrcamentoEspaco(
        UnidadeCobranca unidade,
        BigDecimal precoUnitario,
        int duracaoMinutos,
        BigDecimal precoIntegral) {}
