package com.Juppi.serve.catalogo.dominio;

import java.math.BigDecimal;

public record DadosArena(
        String nome,
        String descricao,
        String endereco,
        String bairro,
        String cidade,
        String estado,
        BigDecimal latitude,
        BigDecimal longitude,
        String fusoHorario,
        String telefoneContato) {}
