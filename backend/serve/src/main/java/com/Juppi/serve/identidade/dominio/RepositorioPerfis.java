package com.Juppi.serve.identidade.dominio;

import java.util.Optional;
import java.util.UUID;

/** Persiste exclusivamente os dados dos perfis de atleta e proprietário. */
public interface RepositorioPerfis {
    Optional<AtletaDetalhado> buscarAtleta(UUID usuario);

    Optional<ProprietarioDetalhado> buscarProprietario(UUID usuario);

    boolean atualizarAtleta(UUID usuario, AtualizacaoAtleta dados);

    boolean atualizarProprietario(
            UUID usuario, AtualizacaoProprietario dados, boolean novaAprovacao);

    boolean desativarPerfil(UUID usuario, PapelUsuario perfil, long versao);
}
