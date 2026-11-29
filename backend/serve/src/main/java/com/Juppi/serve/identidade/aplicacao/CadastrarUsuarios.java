package com.Juppi.serve.identidade.aplicacao;

import com.Juppi.serve.identidade.dominio.CadastroCriado;
import com.Juppi.serve.identidade.dominio.DadosAtleta;
import com.Juppi.serve.identidade.dominio.DadosProprietario;

public interface CadastrarUsuarios {

    CadastroCriado atleta(String email, String senha, DadosAtleta dados);

    CadastroCriado proprietario(String email, String senha, DadosProprietario dados);
}
