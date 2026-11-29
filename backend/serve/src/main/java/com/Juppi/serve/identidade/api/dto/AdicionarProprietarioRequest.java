package com.Juppi.serve.identidade.api.dto;

import com.Juppi.serve.identidade.dominio.DadosProprietario;
import com.Juppi.serve.identidade.dominio.TipoDocumento;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record AdicionarProprietarioRequest(
        @NotBlank @Size(max = 150) String razaoSocial,
        @NotNull TipoDocumento tipoDocumento,
        @NotBlank @Size(max = 14) String numeroDocumento,
        @Size(max = 20) String telefone) {
    public DadosProprietario paraDominio() {
        return new DadosProprietario(razaoSocial, tipoDocumento, numeroDocumento, telefone);
    }
}
