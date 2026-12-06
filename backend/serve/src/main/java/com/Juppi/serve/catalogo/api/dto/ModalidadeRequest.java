package com.Juppi.serve.catalogo.api.dto;

import com.Juppi.serve.catalogo.dominio.DadosModalidade;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ModalidadeRequest(
        @NotBlank @Size(min = 2, max = 50) String nome, @Size(max = 150) String descricao) {
    public DadosModalidade paraDominio() {
        return new DadosModalidade(nome, descricao);
    }
}
