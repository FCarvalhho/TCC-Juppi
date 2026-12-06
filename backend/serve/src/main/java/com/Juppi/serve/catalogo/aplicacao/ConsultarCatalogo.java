package com.Juppi.serve.catalogo.aplicacao;

import com.Juppi.serve.catalogo.dominio.Arena;
import com.Juppi.serve.catalogo.dominio.Esporte;
import com.Juppi.serve.catalogo.dominio.Quadra;

import java.util.List;
import java.util.UUID;

public interface ConsultarCatalogo {

    List<Esporte> esportes();

    List<Arena> arenas(String nome, String cidade, int pagina);

    List<Arena> buscar(String termo, String cidade, int pagina);

    Arena arena(UUID id);

    List<Quadra> quadras(UUID arena);
}
