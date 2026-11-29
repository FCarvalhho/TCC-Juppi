package com.Juppi.serve.avaliacoes.dominio;

import java.math.BigDecimal;
import java.util.UUID;

public record Reputacao(UUID recursoId, BigDecimal media, long quantidadeAvaliacoes) {}
