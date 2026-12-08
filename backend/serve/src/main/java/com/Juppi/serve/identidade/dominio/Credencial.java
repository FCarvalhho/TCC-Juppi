package com.Juppi.serve.identidade.dominio;

import java.time.Instant;
import java.util.UUID;

public record Credencial(
        UUID id,
        String email,
        String hashSenha,
        boolean ativo,
        Instant bloqueadoAte,
        boolean emailConfirmado) {}
