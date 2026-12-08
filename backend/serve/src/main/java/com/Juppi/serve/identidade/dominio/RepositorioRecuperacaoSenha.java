package com.Juppi.serve.identidade.dominio;

import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

public interface RepositorioRecuperacaoSenha {
    void substituirToken(UUID usuario, String hash, Instant criado, Instant expira);

    Optional<TokenRecuperacao> localizar(String hash);

    boolean consumir(String hash, Instant agora);

    void redefinirSenha(UUID usuario, String hashSenha, Instant agora);

    void registrarFalhaEnvio(UUID usuario, String hash);
}
