package com.Juppi.serve.identidade.api.dto;

import com.Juppi.serve.identidade.dominio.AtletaDetalhado;
import com.Juppi.serve.identidade.dominio.PreferenciasAtleta;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

public record AtletaDetalhadoResponse(
        UUID usuarioId,
        String nomeCompleto,
        String cpf,
        LocalDate dataNascimento,
        long versao,
        Instant criadoEm,
        Instant atualizadoEm,
        String fotoUrl,
        List<Integer> esporteIds) {
    public static AtletaDetalhadoResponse de(AtletaDetalhado a) {
        return de(a, new PreferenciasAtleta(null, List.of()));
    }

    public static AtletaDetalhadoResponse de(AtletaDetalhado a, PreferenciasAtleta preferencias) {
        return new AtletaDetalhadoResponse(
                a.usuarioId(),
                a.nomeCompleto(),
                a.cpf(),
                a.dataNascimento(),
                a.versao(),
                a.criadoEm(),
                a.atualizadoEm(),
                preferencias.fotoUrl(),
                preferencias.esporteIds());
    }

    @Override
    public String toString() {
        return "AtletaDetalhadoResponse[dados pessoais protegidos]";
    }
}
