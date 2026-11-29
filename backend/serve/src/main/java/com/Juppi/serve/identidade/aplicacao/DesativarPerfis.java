package com.Juppi.serve.identidade.aplicacao;

import com.Juppi.serve.identidade.dominio.DesativacaoPerfil;

import java.util.UUID;

public interface DesativarPerfis {
    DesativacaoPerfil desativarAtleta(UUID usuario, long versao);

    DesativacaoPerfil desativarProprietario(UUID usuario, long versao);
}
