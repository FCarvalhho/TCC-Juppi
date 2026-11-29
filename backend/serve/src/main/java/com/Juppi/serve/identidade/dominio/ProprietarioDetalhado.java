package com.Juppi.serve.identidade.dominio;

import java.time.Instant;
import java.util.UUID;

public record ProprietarioDetalhado(
        UUID usuarioId,
        String razaoSocial,
        String nomeFantasia,
        TipoDocumento tipoDocumento,
        String numeroDocumento,
        String telefone,
        SituacaoValidacao situacao,
        String motivoValidacao,
        long versao,
        Instant criadoEm,
        Instant atualizadoEm) {
    @Override
    public String toString() {
        return "ProprietarioDetalhado[dados pessoais protegidos]";
    }
}
