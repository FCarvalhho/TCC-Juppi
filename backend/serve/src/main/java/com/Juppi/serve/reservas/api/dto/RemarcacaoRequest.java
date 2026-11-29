package com.Juppi.serve.reservas.api.dto;

import jakarta.validation.constraints.NotNull;

import java.time.OffsetDateTime;
import java.util.UUID;

public record RemarcacaoRequest(@NotNull UUID quadraId, @NotNull OffsetDateTime inicio) {}
