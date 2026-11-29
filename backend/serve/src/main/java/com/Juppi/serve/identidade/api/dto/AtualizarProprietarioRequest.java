package com.Juppi.serve.identidade.api.dto;

import com.Juppi.serve.identidade.dominio.AtualizacaoProprietario;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;

public record AtualizarProprietarioRequest(
        @NotBlank @Size(max = 150) String razaoSocial,
        @Size(max = 150) String nomeFantasia,
        @Size(max = 20) String telefone,
        @NotNull @PositiveOrZero Long versao) {
    public AtualizacaoProprietario paraDominio() {
        return new AtualizacaoProprietario(razaoSocial, nomeFantasia, telefone, versao);
    }

    @Override
    public String toString() {
        return "AtualizarProprietarioRequest[dados protegidos]";
    }
}
