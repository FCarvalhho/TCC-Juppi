package com.Juppi.serve.identidade.api.dto;

import com.Juppi.serve.identidade.dominio.Acesso;
import com.Juppi.serve.identidade.dominio.PapelUsuario;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record AcessoResponse(
        UUID usuarioId,
        String email,
        List<PapelUsuario> papeis,
        String token,
        String tipoToken,
        Instant expiraEm) {

    public AcessoResponse {
        papeis = List.copyOf(papeis);
    }

    public static AcessoResponse de(Acesso a) {
        return new AcessoResponse(
                a.usuarioId(), a.email(), a.papeis(), a.token(), a.tipoToken(), a.expiraEm());
    }

    @Override
    public String toString() {
        return "AcessoResponse[credenciais protegidas]";
    }
}
