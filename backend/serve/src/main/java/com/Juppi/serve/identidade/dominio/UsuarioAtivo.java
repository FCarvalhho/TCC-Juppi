package com.Juppi.serve.identidade.dominio;

import java.util.List;
import java.util.UUID;

public record UsuarioAtivo(UUID id, String email, List<PapelUsuario> papeis) {
    public UsuarioAtivo {
        papeis = List.copyOf(papeis);
    }
}
