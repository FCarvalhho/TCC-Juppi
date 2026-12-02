package com.Juppi.serve.identidade.dominio;

import java.util.List;
import java.util.UUID;

public record Perfil(
        UUID usuarioId,
        String email,
        List<PapelUsuario> papeis,
        String nomeAtleta,
        String razaoSocial) {
    public Perfil {
        papeis = List.copyOf(papeis);
    }
}
