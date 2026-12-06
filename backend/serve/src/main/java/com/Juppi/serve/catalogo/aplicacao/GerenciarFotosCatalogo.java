package com.Juppi.serve.catalogo.aplicacao;

import com.Juppi.serve.catalogo.dominio.FotoCatalogo;
import com.Juppi.serve.catalogo.dominio.TipoRecursoCatalogo;

import java.util.UUID;

public interface GerenciarFotosCatalogo {
    FotoCatalogo consultarPublica(TipoRecursoCatalogo tipo, UUID recurso);

    FotoCatalogo consultarDoProprietario(UUID usuario, TipoRecursoCatalogo tipo, UUID recurso);

    long atualizar(UUID usuario, TipoRecursoCatalogo tipo, UUID recurso, FotoCatalogo foto);

    void remover(UUID usuario, TipoRecursoCatalogo tipo, UUID recurso);
}
