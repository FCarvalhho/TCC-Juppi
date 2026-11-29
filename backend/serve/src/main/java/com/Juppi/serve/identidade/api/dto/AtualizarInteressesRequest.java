package com.Juppi.serve.identidade.api.dto;

import jakarta.validation.constraints.*;

import java.util.List;

public record AtualizarInteressesRequest(
        @NotNull @Size(max = 30) List<@NotNull @Positive Integer> esporteIds,
        @NotNull @PositiveOrZero Long versao) {}
