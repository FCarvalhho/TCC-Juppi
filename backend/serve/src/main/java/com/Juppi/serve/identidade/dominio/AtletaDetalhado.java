package com.Juppi.serve.identidade.dominio;

import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

public record AtletaDetalhado(
        UUID usuarioId,
        String nomeCompleto,
        String cpf,
        LocalDate dataNascimento,
        long versao,
        Instant criadoEm,
        Instant atualizadoEm) {
    @Override
    public String toString() {
        return "AtletaDetalhado[dados pessoais protegidos]";
    }
}
