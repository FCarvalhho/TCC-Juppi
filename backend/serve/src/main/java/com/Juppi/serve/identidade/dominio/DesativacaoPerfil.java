package com.Juppi.serve.identidade.dominio;

import java.util.List;

public record DesativacaoPerfil(
        PapelUsuario perfilDesativado,
        boolean contaDesativada,
        List<PapelUsuario> perfisRestantes) {
    public DesativacaoPerfil {
        perfisRestantes = List.copyOf(perfisRestantes);
    }
}
