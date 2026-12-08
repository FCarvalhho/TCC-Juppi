package com.Juppi.serve.identidade.api.dto;

import com.Juppi.serve.identidade.dominio.DadosAtleta;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Past;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;

public record CadastroAtletaRequest(
        @NotBlank @Email @Size(max = 255) String email,
        @NotBlank @Size(min = 12, max = 128) String senha,
        @NotBlank @Size(max = 150) String nomeCompleto,
        @NotBlank @Pattern(regexp = "[0-9]{11}") String cpf,
        @NotNull @Past LocalDate dataNascimento) {

    public DadosAtleta atleta() {
        return new DadosAtleta(nomeCompleto, cpf, dataNascimento);
    }

    @Override
    public String toString() {
        return "CadastroAtletaRequest[dados protegidos]";
    }
}
