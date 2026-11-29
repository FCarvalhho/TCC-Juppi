package com.Juppi.serve.catalogo.api.dto;

import com.Juppi.serve.catalogo.dominio.DadosArena;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

public record ArenaRequest(
        @NotBlank @Size(max = 100) String nome,
        @Size(max = 2000) String descricao,
        @NotBlank @Size(max = 500) String endereco,
        @Size(max = 100) String bairro,
        @NotBlank @Size(max = 100) String cidade,
        @NotBlank @Pattern(regexp = "[A-Za-z]{2}") String estado,
        @NotNull @DecimalMin("-90") @DecimalMax("90") BigDecimal latitude,
        @NotNull @DecimalMin("-180") @DecimalMax("180") BigDecimal longitude,
        @Size(max = 60) String fusoHorario,
        @Size(max = 20) String telefoneContato) {

    public DadosArena paraDominio() {
        return new DadosArena(
                nome,
                descricao,
                endereco,
                bairro,
                cidade,
                estado,
                latitude,
                longitude,
                fusoHorario,
                telefoneContato);
    }
}
