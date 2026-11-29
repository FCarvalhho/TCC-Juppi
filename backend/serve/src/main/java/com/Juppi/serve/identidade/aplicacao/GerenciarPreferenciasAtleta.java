package com.Juppi.serve.identidade.aplicacao;

import com.Juppi.serve.identidade.dominio.FotoAtleta;
import com.Juppi.serve.identidade.dominio.PreferenciasAtleta;

import java.util.List;
import java.util.UUID;

public interface GerenciarPreferenciasAtleta {
    PreferenciasAtleta consultar(UUID usuario);

    FotoAtleta foto(UUID usuario);

    void atualizarInteresses(UUID usuario, List<Integer> esportes, long versao);

    void atualizarFoto(UUID usuario, FotoAtleta foto, long versao);

    void removerFoto(UUID usuario, long versao);
}
