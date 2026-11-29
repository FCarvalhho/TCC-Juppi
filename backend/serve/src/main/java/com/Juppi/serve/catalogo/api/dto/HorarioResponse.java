package com.Juppi.serve.catalogo.api.dto;

import com.Juppi.serve.catalogo.dominio.HorarioSemanal;

import java.time.LocalTime;

public record HorarioResponse(int diaDaSemana, LocalTime horaInicio, LocalTime horaFim) {

    public static HorarioResponse de(HorarioSemanal h) {
        return new HorarioResponse(h.diaDaSemana(), h.horaInicio(), h.horaFim());
    }
}
