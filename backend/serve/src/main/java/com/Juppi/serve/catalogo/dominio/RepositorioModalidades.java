package com.Juppi.serve.catalogo.dominio;

import com.Juppi.serve.comum.dominio.Paginacao;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface RepositorioModalidades {
    boolean administradorAtivo(UUID usuario);

    void bloquearNome(String nome);

    Optional<Modalidade> buscarPorNome(String nome);

    Modalidade criar(DadosModalidade dados, UUID usuario, AbrangenciaModalidade abrangencia);

    Modalidade tornarGlobal(int modalidade, String descricao);

    boolean vincularArena(UUID arena, int modalidade, String descricao, UUID usuario);

    Optional<Modalidade> buscarNaArena(UUID arena, int modalidade);

    List<Modalidade> listarDaArena(UUID arena, String nome, Paginacao pagina);

    List<Modalidade> listarPublicas(String nome, Paginacao pagina);

    List<Modalidade> listarTodas(String nome, Paginacao pagina);
}
