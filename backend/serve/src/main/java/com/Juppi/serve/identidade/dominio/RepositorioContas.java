package com.Juppi.serve.identidade.dominio;

import java.util.List;
import java.util.UUID;

/** Estado da conta e seus papéis, sem responsabilidade por dados de perfil ou sessões. */
public interface RepositorioContas {
    boolean bloquearContaAtiva(UUID usuario);

    List<PapelUsuario> consultarPapeis(UUID usuario);

    void removerPapel(UUID usuario, PapelUsuario papel);

    void desativarContaSemPapeis(UUID usuario);
}
