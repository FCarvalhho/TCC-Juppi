package com.Juppi.serve.identidade.dominio;

import java.util.List;
import java.util.UUID;

public record CadastroCriado(UUID usuarioId, List<PapelUsuario> papeis) {
    public CadastroCriado {
        papeis = List.copyOf(papeis);
    }
}
