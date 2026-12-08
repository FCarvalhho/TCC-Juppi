package com.Juppi.serve.catalogo.api.dto;

import com.Juppi.serve.catalogo.dominio.HorarioSemanal;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

import java.time.LocalTime;

public record HorarioRequest(
        @NotNull @Min(0) @Max(6) Integer diaDaSemana,
        @NotNull LocalTime horaInicio,
        @NotNull LocalTime horaFim) {
    public HorarioSemanal paraDominio() {
        return new HorarioSemanal(diaDaSemana, horaInicio, horaFim);
    }
}
