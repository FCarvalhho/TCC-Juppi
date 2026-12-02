package com.Juppi.serve.catalogo.dominio;

import java.util.UUID;

/** Contrato do catálogo para encerrar a disponibilidade das arenas de um titular. */
public interface DesativarArenasDoProprietario {
    void desativar(UUID proprietario);
}
