package com.Juppi.serve.comum.api.dto;

import com.Juppi.serve.comum.dominio.CodigoErro;

import java.time.Instant;
import java.util.List;

public record ErroResponse(
        String erro,
        Instant horario,
        CodigoErro codigo,
        List<ErroCampoResponse> campos,
        String identificador) {

    public ErroResponse {
        campos = List.copyOf(campos);
    }
}
