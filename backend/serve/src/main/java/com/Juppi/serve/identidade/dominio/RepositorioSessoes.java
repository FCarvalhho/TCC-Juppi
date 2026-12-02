package com.Juppi.serve.identidade.dominio;

import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

public interface RepositorioSessoes {

    void criar(UUID usuario, String hashToken, Instant expiraEm);

    Optional<UsuarioAtivo> localizar(String hashToken);

    boolean revogar(UUID usuario, String hashToken);
}
