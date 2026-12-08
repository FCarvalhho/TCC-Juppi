package com.Juppi.serve.administracao.aplicacao;

import com.Juppi.serve.catalogo.dominio.Arena;
import com.Juppi.serve.identidade.dominio.ProprietarioResumo;

import java.util.List;
import java.util.UUID;

public interface AdministrarCatalogo {

    List<ProprietarioResumo> proprietarios(int pagina);

    List<Arena> arenas(int pagina);

    void aprovarProprietario(UUID administrador, UUID proprietario);

    void rejeitarProprietario(UUID administrador, UUID proprietario, String motivo);

    void aprovarArena(UUID administrador, UUID arena);

    void rejeitarArena(UUID administrador, UUID arena);
}
