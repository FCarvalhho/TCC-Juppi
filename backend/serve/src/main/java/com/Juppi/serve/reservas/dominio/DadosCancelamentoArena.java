package com.Juppi.serve.reservas.dominio;

import java.math.BigDecimal;

public record DadosCancelamentoArena(
        String motivo, BigDecimal percentualBeneficio, Integer validadeSemanas) {}
