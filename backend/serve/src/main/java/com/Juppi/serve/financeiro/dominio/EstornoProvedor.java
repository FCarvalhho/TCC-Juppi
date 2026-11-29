package com.Juppi.serve.financeiro.dominio;

import java.math.BigDecimal;

public record EstornoProvedor(String dataCriacao, BigDecimal valor, String status) {}
