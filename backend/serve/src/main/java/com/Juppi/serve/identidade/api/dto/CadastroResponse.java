package com.Juppi.serve.identidade.api.dto;

import com.Juppi.serve.identidade.dominio.CadastroCriado;
import com.Juppi.serve.identidade.dominio.PapelUsuario;

import java.util.List;
import java.util.UUID;

public record CadastroResponse(UUID usuarioId, List<PapelUsuario> papeis) {

    public CadastroResponse {
        papeis = List.copyOf(papeis);
    }

    public static CadastroResponse de(CadastroCriado c) {
        return new CadastroResponse(c.usuarioId(), c.papeis());
    }
}
