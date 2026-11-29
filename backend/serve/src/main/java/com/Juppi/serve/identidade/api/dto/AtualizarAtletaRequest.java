package com.Juppi.serve.identidade.api.dto;

import com.Juppi.serve.identidade.dominio.AtualizacaoAtleta;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;

public record AtualizarAtletaRequest(
        @NotBlank @Size(max = 150) String nomeCompleto, @NotNull @PositiveOrZero Long versao) {
    public AtualizacaoAtleta paraDominio() {
        return new AtualizacaoAtleta(nomeCompleto, versao);
    }

    @Override
    public String toString() {
        return "AtualizarAtletaRequest[dados protegidos]";
    }
}
