package com.Juppi.serve.administracao.api.dto;

import com.Juppi.serve.identidade.dominio.ProprietarioResumo;
import com.Juppi.serve.identidade.dominio.SituacaoValidacao;

import java.util.UUID;

public record ProprietarioResponse(UUID id, String razaoSocial, SituacaoValidacao situacao) {

    public static ProprietarioResponse de(ProprietarioResumo p) {
        return new ProprietarioResponse(p.id(), p.razaoSocial(), p.situacao());
    }
}
