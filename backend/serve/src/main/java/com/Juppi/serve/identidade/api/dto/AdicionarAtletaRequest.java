package com.Juppi.serve.identidade.api.dto;

import com.Juppi.serve.identidade.dominio.DadosAtleta;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Past;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;

public record AdicionarAtletaRequest(
        @NotBlank @Size(max = 150) String nomeCompleto,
        @NotBlank @Pattern(regexp = "[0-9]{11}") String cpf,
        @NotNull @Past LocalDate dataNascimento) {
    public DadosAtleta paraDominio() {
        return new DadosAtleta(nomeCompleto, cpf, dataNascimento);
    }
}
