package com.Juppi.serve.catalogo.aplicacao;

import java.util.UUID;

public interface GerenciarCicloCatalogo {
    void pausarArena(UUID usuario, UUID arena);

    void reativarArena(UUID usuario, UUID arena);

    void excluirArena(UUID usuario, UUID arena);

    void pausarQuadra(UUID usuario, UUID quadra);

    void reativarQuadra(UUID usuario, UUID quadra);

    void excluirQuadra(UUID usuario, UUID quadra);
}
