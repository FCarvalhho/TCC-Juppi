package com.Juppi.serve.administracao.api.dto;

import jakarta.validation.constraints.Size;

public record RejeicaoProprietarioRequest(@Size(max = 1000) String motivo) {}
