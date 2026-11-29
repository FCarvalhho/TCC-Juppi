package com.Juppi.serve.catalogo.dominio;

import java.util.UUID;

public interface ConsultarPendenciasCatalogo {
    boolean possuiPendencias(UUID arena, UUID quadra);

    boolean possuiCompromissos(UUID arena, UUID quadra, Integer esporte);
}
