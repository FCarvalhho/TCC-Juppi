package com.Juppi.serve.identidade.api.dto;

import com.Juppi.serve.identidade.dominio.PapelUsuario;
import com.Juppi.serve.identidade.dominio.Perfil;

import java.util.List;
import java.util.UUID;

public record PerfilResponse(
        UUID usuarioId,
        String email,
        List<PapelUsuario> papeis,
        String nomeAtleta,
        String razaoSocial) {

    public PerfilResponse {
        papeis = List.copyOf(papeis);
    }

    public static PerfilResponse de(Perfil p) {
        return new PerfilResponse(
                p.usuarioId(), p.email(), p.papeis(), p.nomeAtleta(), p.razaoSocial());
    }
}
