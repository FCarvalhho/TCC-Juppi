package com.Juppi.serve.reservas.api.dto;

import com.Juppi.serve.reservas.dominio.DadosCancelamentoArena;

import jakarta.validation.constraints.*;

import java.math.BigDecimal;

public record CancelamentoArenaRequest(
        @NotBlank @Size(max = 1000) String motivo,
        @DecimalMin("25") @DecimalMax("100") @Digits(integer = 3, fraction = 2)
                BigDecimal percentualBeneficio,
        @Min(1) @Max(4) Integer validadeSemanas) {
    public DadosCancelamentoArena paraDominio() {
        return new DadosCancelamentoArena(motivo, percentualBeneficio, validadeSemanas);
    }
}
