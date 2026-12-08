package com.Juppi.serve.catalogo.dominio;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface RepositorioQuadras {

    Optional<ContextoQuadra> buscarContexto(UUID id);

    Optional<ContextoQuadra> bloquear(UUID id);

    List<Quadra> listar(UUID arena);

    Optional<Quadra> buscar(UUID id, int esporte);

    Optional<QuadraGerenciada> buscarGestao(UUID quadra);

    List<QuadraGerenciada> listarGestao(UUID arena);

    void alterarAtividade(UUID quadra, boolean ativa);

    void excluir(UUID quadra);

    List<Esporte> esportes();

    boolean esporteExiste(int esporte);

    boolean modalidadePermitidaNaArena(UUID arena, int esporte);

    boolean modalidadeDisponivel(UUID quadra, int esporte);

    boolean haQuadraPublicavel(UUID arena);

    UUID criar(UUID arena, DadosQuadra dados);

    void atualizar(UUID id, DadosQuadra dados);
}
