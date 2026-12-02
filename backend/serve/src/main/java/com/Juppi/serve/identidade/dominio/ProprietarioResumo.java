package com.Juppi.serve.identidade.dominio;

import java.util.UUID;

public record ProprietarioResumo(UUID id, String razaoSocial, SituacaoValidacao situacao) {}
