package com.Juppi.serve.identidade.dominio;

import java.util.UUID;

public interface RevogarSessoesDoUsuario {
    void revogarPorDesativacaoPerfil(UUID usuario);
}
