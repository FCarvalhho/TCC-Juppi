package com.Juppi.serve.catalogo.dominio;

import java.util.Optional;
import java.util.UUID;

public interface RepositorioFotosCatalogo {
    Optional<FotoCatalogo> buscar(TipoRecursoCatalogo tipo, UUID recurso);

    Optional<FotoCatalogo> buscarPublica(TipoRecursoCatalogo tipo, UUID recurso);

    long substituir(TipoRecursoCatalogo tipo, UUID recurso, FotoCatalogo foto);

    boolean remover(TipoRecursoCatalogo tipo, UUID recurso);
}
