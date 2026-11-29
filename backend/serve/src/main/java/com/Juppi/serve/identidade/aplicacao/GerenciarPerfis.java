package com.Juppi.serve.identidade.aplicacao;

import com.Juppi.serve.identidade.dominio.AtletaDetalhado;
import com.Juppi.serve.identidade.dominio.AtualizacaoAtleta;
import com.Juppi.serve.identidade.dominio.AtualizacaoProprietario;
import com.Juppi.serve.identidade.dominio.CadastroCriado;
import com.Juppi.serve.identidade.dominio.DadosAtleta;
import com.Juppi.serve.identidade.dominio.DadosProprietario;
import com.Juppi.serve.identidade.dominio.Perfil;
import com.Juppi.serve.identidade.dominio.ProprietarioDetalhado;

import java.util.UUID;

public interface GerenciarPerfis {

    Perfil consultar(UUID usuario);

    AtletaDetalhado consultarAtleta(UUID usuario);

    ProprietarioDetalhado consultarProprietario(UUID usuario);

    AtletaDetalhado atualizarAtleta(UUID usuario, AtualizacaoAtleta dados);

    ProprietarioDetalhado atualizarProprietario(UUID usuario, AtualizacaoProprietario dados);

    CadastroCriado adicionarAtleta(UUID usuario, DadosAtleta dados);

    CadastroCriado adicionarProprietario(UUID usuario, DadosProprietario dados);
}
