package com.Juppi.serve.avaliacoes.api.dto;

import jakarta.validation.constraints.*;

import java.util.UUID;

public record NovaAvaliacaoRequest(
        @NotNull UUID reservaId,
        @NotNull @Min(1) @Max(5) Integer nota,
        @Size(max = 2000) String comentario) {}
