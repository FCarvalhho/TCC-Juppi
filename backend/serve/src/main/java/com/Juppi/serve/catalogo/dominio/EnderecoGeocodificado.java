package com.Juppi.serve.catalogo.dominio;

import java.math.BigDecimal;

public record EnderecoGeocodificado(
        String enderecoFormatado, BigDecimal latitude, BigDecimal longitude, String fusoHorario) {}
