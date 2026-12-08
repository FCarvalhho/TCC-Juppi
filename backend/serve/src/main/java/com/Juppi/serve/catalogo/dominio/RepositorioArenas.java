package com.Juppi.serve.catalogo.dominio;

import com.Juppi.serve.comum.dominio.Paginacao;

import java.time.Instant;
import java.time.ZoneId;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface RepositorioArenas {

    Optional<Arena> buscar(UUID id);

    Optional<Arena> bloquear(UUID id);

    List<Arena> listarPublicadas(String nome, String cidade, Paginacao pagina);

    List<Arena> buscarPublicadas(String termo, String cidade, Paginacao pagina);

    List<Arena> listarDoProprietario(UUID proprietario);

    List<Arena> listarAdministrativas(Paginacao pagina);

    UUID criar(UUID proprietario, DadosArena dados, ZoneId fuso);

    void atualizar(UUID id, DadosArena dados, ZoneId fuso, boolean novaAprovacao);

    void alterarAtividade(UUID arena, boolean ativa);

    void excluir(UUID arena);

    void decidir(UUID id, SituacaoPublicacao situacao, UUID administrador, Instant instante);
}
