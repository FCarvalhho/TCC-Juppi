package com.Juppi.serve.catalogo.api.dto;

import com.Juppi.serve.catalogo.dominio.EnderecoGeocodificado;

import java.math.BigDecimal;

public record EnderecoGeocodificadoResponse(
        String enderecoFormatado, BigDecimal latitude, BigDecimal longitude, String fusoHorario) {
    public static EnderecoGeocodificadoResponse de(EnderecoGeocodificado e) {
        return new EnderecoGeocodificadoResponse(
                e.enderecoFormatado(), e.latitude(), e.longitude(), e.fusoHorario());
    }
}
