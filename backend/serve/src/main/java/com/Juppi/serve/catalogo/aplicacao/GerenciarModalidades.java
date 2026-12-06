package com.Juppi.serve.catalogo.aplicacao;

import com.Juppi.serve.catalogo.dominio.DadosModalidade;
import com.Juppi.serve.catalogo.dominio.Modalidade;

import java.util.List;
import java.util.UUID;

public interface GerenciarModalidades {
    Modalidade cadastrarGlobal(UUID administrador, DadosModalidade dados);

    Modalidade disponibilizarNaArena(UUID usuario, UUID arena, DadosModalidade dados);

    List<Modalidade> listarDaArena(UUID usuario, UUID arena, String nome, int pagina);

    List<Modalidade> listarPublicas(String nome, int pagina);

    List<Modalidade> listarAdministracao(UUID usuario, String nome, int pagina);
}
