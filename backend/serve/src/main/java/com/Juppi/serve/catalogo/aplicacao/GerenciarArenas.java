package com.Juppi.serve.catalogo.aplicacao;

import com.Juppi.serve.catalogo.dominio.Arena;
import com.Juppi.serve.catalogo.dominio.DadosArena;

import java.util.List;
import java.util.UUID;

public interface GerenciarArenas {

    List<Arena> listar(UUID usuario);

    Arena consultar(UUID usuario, UUID arena);

    Arena criar(UUID usuario, DadosArena dados);

    Arena atualizar(UUID usuario, UUID arena, DadosArena dados);
}
