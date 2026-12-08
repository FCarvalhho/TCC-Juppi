package com.Juppi.serve.reservas.dominio;

import com.Juppi.serve.catalogo.dominio.UnidadeCobranca;

import java.math.BigDecimal;

/** Valores registrados na contratação, independentes de alterações futuras no catálogo. */
public record CondicoesContratadas(
        UnidadeCobranca unidadeCobranca,
        BigDecimal precoUnitario,
        int duracaoMinutos,
        BigDecimal precoIntegral) {}
