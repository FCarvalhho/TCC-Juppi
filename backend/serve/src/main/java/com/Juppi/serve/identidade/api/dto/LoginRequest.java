package com.Juppi.serve.identidade.api.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record LoginRequest(
        @NotBlank @Email @Size(max = 255) String email, @NotBlank @Size(max = 128) String senha) {
    @Override
    public String toString() {
        return "LoginRequest[credenciais protegidas]";
    }
}
