package com.Juppi.serve.identidade.api.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record SolicitarRecuperacaoRequest(@NotBlank @Email @Size(max = 255) String email) {
    @Override
    public String toString() {
        return "SolicitarRecuperacaoRequest[dados protegidos]";
    }
}
