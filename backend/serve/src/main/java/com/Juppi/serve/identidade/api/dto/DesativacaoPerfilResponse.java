package com.Juppi.serve.identidade.api.dto;

import com.Juppi.serve.identidade.dominio.DesativacaoPerfil;
import com.Juppi.serve.identidade.dominio.PapelUsuario;

import java.util.List;

public record DesativacaoPerfilResponse(
        PapelUsuario perfilDesativado,
        boolean contaDesativada,
        List<PapelUsuario> perfisRestantes) {
    public DesativacaoPerfilResponse {
        perfisRestantes = List.copyOf(perfisRestantes);
    }

    public static DesativacaoPerfilResponse de(DesativacaoPerfil d) {
        return new DesativacaoPerfilResponse(
                d.perfilDesativado(), d.contaDesativada(), d.perfisRestantes());
    }
}
