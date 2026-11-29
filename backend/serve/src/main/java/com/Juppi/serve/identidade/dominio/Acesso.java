package com.Juppi.serve.identidade.dominio;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record Acesso(
        UUID usuarioId,
        String email,
        List<PapelUsuario> papeis,
        String token,
        String tipoToken,
        Instant expiraEm) {

    public Acesso {
        papeis = List.copyOf(papeis);
    }

    @Override
    public String toString() {
        return "Acesso[credenciais protegidas]";
    }
}
