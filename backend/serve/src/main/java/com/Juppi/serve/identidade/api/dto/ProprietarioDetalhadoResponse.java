package com.Juppi.serve.identidade.api.dto;

import com.Juppi.serve.identidade.dominio.ProprietarioDetalhado;
import com.Juppi.serve.identidade.dominio.SituacaoValidacao;
import com.Juppi.serve.identidade.dominio.TipoDocumento;

import java.time.Instant;
import java.util.UUID;

public record ProprietarioDetalhadoResponse(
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
    public static ProprietarioDetalhadoResponse de(ProprietarioDetalhado p) {
        return new ProprietarioDetalhadoResponse(
                p.usuarioId(),
                p.razaoSocial(),
                p.nomeFantasia(),
                p.tipoDocumento(),
                p.numeroDocumento(),
                p.telefone(),
                p.situacao(),
                p.motivoValidacao(),
                p.versao(),
                p.criadoEm(),
                p.atualizadoEm());
    }

    @Override
    public String toString() {
        return "ProprietarioDetalhadoResponse[dados pessoais protegidos]";
    }
}
